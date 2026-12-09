import { requiresStudentEditRevisions } from '../src/server/storageClientContract.js';
import {
  getKoreanDateKey,
  getClasswordEntryRetentionCutoff,
  isClasswordDateKey,
  isClasswordInitial,
  isClasswordMonthKey,
  validateClasswordWord,
} from '../src/lib/classword.js';
import {
  buildTeacherClasswordQuiz,
  getDailyClasswordQuizDefinition,
  isClasswordQuizDefinitionAnswerCorrect,
  toClasswordQuizPrompt,
  type ClasswordQuizCompletion,
  type ClasswordQuizPrompt,
  type ClasswordQuizTeacherInput,
} from '../src/lib/classwordQuiz.js';
import {
  assertClasswordParticipation,
  ClasswordScheduleError,
  getClasswordDisplayDate,
  isClasswordWeekday,
} from '../src/lib/classwordSchedule.js';
import {
  ClasswordRepositoryError,
  deleteClasswordDateEntries,
  deleteClasswordEntry,
  deleteClasswordQuizDefinition,
  loadClasswordBoard,
  loadClasswordRounds,
  loadClasswordRequestResult,
  loadClasswordRequestReceipt,
  loadClasswordTopicContext,
  loadClasswordQuizCompletions,
  loadClasswordQuizDefinition,
  loadClasswordQuizRewardAmount,
  loadClasswordStudentRead,
  loadClasswordUsedTopics,
  pruneClasswordEntries,
  saveClasswordEntry,
  saveClasswordQuizCompletion,
  saveClasswordQuizDefinition,
  saveClasswordTopic,
  type ClasswordRepositoryConfiguration,
} from '../src/server/classwordRepository.js';
import { getDeviceSession, type DeviceSession, type RequestHeaders } from '../src/server/deviceSession.js';
import { consumeRequestRateLimit, isCrossSiteRequest } from '../src/server/requestRateLimit.js';
import { storagePayloadHash } from '../src/server/storageV2Repository.js';

type QueryValue = string | readonly string[] | undefined;

interface ApiRequest {
  readonly method?: string;
  readonly body?: unknown;
  readonly headers?: RequestHeaders;
  readonly query?: Readonly<Record<string, QueryValue>>;
}

interface ApiResponse {
  setHeader: (name: string, value: string) => void;
  status: (statusCode: number) => ApiResponse;
  json: (body: unknown) => void;
}

type ClasswordAction = (
  | {
      readonly type: 'save_entry';
      readonly entryId?: string;
      readonly expectedRevision?: string;
      readonly expectedTopic?: string;
      readonly dateKey: string;
      readonly initial: import('../src/lib/classword.js').ClasswordInitial;
      readonly word: string;
    }
  | { readonly type: 'delete_entry'; readonly entryId: string }
  | { readonly type: 'answer_quiz'; readonly dateKey: string; readonly answer: string; readonly expectedQuestionId?: string }
  | { readonly type: 'save_quiz'; readonly input: ClasswordQuizTeacherInput }
  | { readonly type: 'delete_quiz'; readonly dateKey: string }
  | { readonly type: 'save_topic'; readonly dateKey: string; readonly topic: string }
  | { readonly type: 'delete_date_entries'; readonly dateKey: string; readonly confirmation: 'DELETE' }) & { readonly requestId: string };

class ClasswordApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string) {
    super(code);
    this.name = 'ClasswordApiError';
    this.status = status;
    this.code = code;
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
);

const getQueryString = (value: QueryValue): string | null => (
  typeof value === 'string' ? value : null
);

const parseBody = (body: unknown): Record<string, unknown> => {
  let value: unknown;
  try {
    value = typeof body === 'string' ? JSON.parse(body) : body;
  } catch (error) {
    if (error instanceof SyntaxError) throw new ClasswordApiError(400, 'INVALID_BODY');
    throw error;
  }
  if (!isRecord(value) || Buffer.byteLength(JSON.stringify(value), 'utf8') > 4096) {
    throw new ClasswordApiError(400, 'INVALID_BODY');
  }
  return value;
};

const parseAction = (body: unknown): ClasswordAction => {
  const value = parseBody(body);
  if (value.protocolVersion !== 2) throw new ClasswordApiError(409, 'STORAGE_PROTOCOL_REQUIRED');
  if (typeof value.requestId !== 'string' || value.requestId.length < 8 || value.requestId.length > 160) throw new ClasswordApiError(400, 'INVALID_REQUEST_ID');
  if (isClasswordDateKey(value.dateKey)) isClasswordWeekday(value.dateKey);
  const action = value.action;
  if (action === 'save_entry') {
    if (
      !isClasswordDateKey(value.dateKey)
      || !isClasswordInitial(value.initial)
      || typeof value.word !== 'string'
      || value.word.length > 32
      || (value.expectedTopic !== undefined && (typeof value.expectedTopic !== 'string' || value.expectedTopic.length > 200))
      || (value.entryId !== undefined && (typeof value.entryId !== 'string' || value.entryId.length > 160 || typeof value.expectedRevision !== 'string' || !Number.isFinite(Date.parse(value.expectedRevision))))
    ) throw new ClasswordApiError(400, 'INVALID_ENTRY');
    return {
      type: action,
      requestId: value.requestId,
      ...(typeof value.expectedRevision === 'string' ? { expectedRevision: value.expectedRevision } : {}),
      ...(typeof value.expectedTopic === 'string' ? { expectedTopic: value.expectedTopic } : {}),
      ...(typeof value.entryId === 'string' ? { entryId: value.entryId } : {}),
      dateKey: value.dateKey,
      initial: value.initial,
      word: value.word,
    };
  }
  if (action === 'delete_entry') {
    if (typeof value.entryId !== 'string' || value.entryId.length > 160) {
      throw new ClasswordApiError(400, 'INVALID_ENTRY');
    }
    return { type: action, requestId: value.requestId, entryId: value.entryId };
  }
  if (action === 'answer_quiz') {
    if (
      !isClasswordDateKey(value.dateKey)
      || typeof value.answer !== 'string'
      || [...value.answer].length > 20
      || (value.expectedQuestionId !== undefined && (typeof value.expectedQuestionId !== 'string' || value.expectedQuestionId.length < 1 || value.expectedQuestionId.length > 200))
    ) throw new ClasswordApiError(400, 'INVALID_QUIZ_ANSWER');
    return { type: action, requestId: value.requestId, dateKey: value.dateKey, answer: value.answer,
      ...(typeof value.expectedQuestionId === 'string' ? { expectedQuestionId: value.expectedQuestionId } : {}) };
  }
  if (action === 'save_quiz') {
    if (
      !isClasswordDateKey(value.dateKey)
      || typeof value.initialHint !== 'string'
      || typeof value.meaning !== 'string'
      || typeof value.writtenExample !== 'string'
      || typeof value.spokenExample !== 'string'
      || typeof value.answer !== 'string'
    ) throw new ClasswordApiError(400, 'INVALID_QUIZ');
    const input = {
      dateKey: value.dateKey,
      initialHint: value.initialHint,
      meaning: value.meaning,
      writtenExample: value.writtenExample,
      spokenExample: value.spokenExample,
      answer: value.answer,
    };
    try {
      buildTeacherClasswordQuiz(input, 'validation');
    } catch (error) {
      throw new ClasswordApiError(400, error instanceof Error ? error.message : 'INVALID_QUIZ');
    }
    return { type: action, requestId: value.requestId, input };
  }
  if (action === 'delete_quiz') {
    if (!isClasswordDateKey(value.dateKey)) throw new ClasswordApiError(400, 'INVALID_DATE');
    return { type: action, requestId: value.requestId, dateKey: value.dateKey };
  }
  if (action === 'save_topic') {
    if (!isClasswordDateKey(value.dateKey) || typeof value.topic !== 'string' || [...value.topic.trim()].length > 40) {
      throw new ClasswordApiError(400, 'INVALID_TOPIC');
    }
    return { type: action, requestId: value.requestId, dateKey: value.dateKey, topic: value.topic.trim() };
  }
  if (action === 'delete_date_entries') {
    if (!isClasswordDateKey(value.dateKey) || value.confirmation !== 'DELETE') {
      throw new ClasswordApiError(400, 'INVALID_DELETE_CONFIRMATION');
    }
    return { type: action, requestId: value.requestId, dateKey: value.dateKey, confirmation: value.confirmation };
  }
  throw new ClasswordApiError(400, 'INVALID_ACTION');
};

const getConfiguration = (): (ClasswordRepositoryConfiguration & { readonly sessionSecret: string }) | null => {
  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const sessionSecret = process.env.DEVICE_SESSION_SECRET;
  return url && key && sessionSecret && sessionSecret.length >= 32
    ? { url: url.replace(/\/$/, ''), key, sessionSecret }
    : null;
};

const requireTeacher = (session: DeviceSession): void => {
  if (session.role !== 'teacher') throw new ClasswordApiError(403, 'TEACHER_REQUIRED');
};

const pruneExpiredEntries = (configuration: ClasswordRepositoryConfiguration): Promise<void> =>
  pruneClasswordEntries(configuration, getClasswordEntryRetentionCutoff());

const loadResolvedQuiz = async (configuration: ClasswordRepositoryConfiguration, dateKey: string) => {
  const custom = await loadClasswordQuizDefinition(configuration, dateKey);
  return { question: custom ?? getDailyClasswordQuizDefinition(dateKey), source: custom ? 'teacher' as const : 'automatic' as const };
};

const getRequestedDate = (request: ApiRequest, session: DeviceSession): string => {
  const dateKey = getQueryString(request.query?.dateKey) ?? getKoreanDateKey();
  if (!isClasswordDateKey(dateKey)) throw new ClasswordApiError(400, 'INVALID_DATE');
  const displayDate = getClasswordDisplayDate(dateKey);
  return session.role === 'student' ? displayDate : dateKey;
};

const studentQuizState = (dateKey: string, question: ClasswordQuizPrompt, completion: ClasswordQuizCompletion | undefined, rewardAmount: number | null) => ({
  dateKey,
  question,
  completed: completion !== undefined && rewardAmount !== null,
  completedAt: rewardAmount !== null ? completion?.completedAt ?? null : null,
  rewardAmount,
});

const handleGet = async (
  request: ApiRequest,
  response: ApiResponse,
  configuration: ClasswordRepositoryConfiguration,
  session: DeviceSession,
): Promise<void> => {
  const expectedStudent = getQueryString(request.query?.expectedStudentNumber);
  if (expectedStudent !== null && (session.role !== 'student' || expectedStudent !== String(session.studentNumber))) throw new ClasswordApiError(403, 'STUDENT_FORBIDDEN');
  const requestId = getQueryString(request.query?.requestId);
  if (requestId !== null) {
    if (requestId.length < 8 || requestId.length > 160) throw new ClasswordApiError(400, 'INVALID_REQUEST_ID');
    if (getQueryString(request.query?.receiptOnly) === '1') {
      response.status(200).json(await loadClasswordRequestReceipt(configuration, session.role === 'teacher' ? 0 : session.studentNumber, requestId) ?? { status: 'unknown' });
      return;
    }
    const result = await loadClasswordRequestResult(configuration, session.role === 'teacher' ? 0 : session.studentNumber, requestId);
    response.status(200).json({ committed: result !== null, result });
    return;
  }
  if (getQueryString(request.query?.quiz) === '1') {
    const dateKey = getRequestedDate(request, session);
    const resolved = await loadResolvedQuiz(configuration, dateKey);
    const question = toClasswordQuizPrompt(resolved.question);
    const completions = await loadClasswordQuizCompletions(configuration, dateKey, question.id);
    if (session.role === 'teacher') {
      response.status(200).json({
        dateKey,
        question,
        answer: resolved.question.answer,
        source: resolved.source,
        correctStudentNumbers: completions.map((completion) => completion.studentNumber),
      });
      return;
    }
    const completion = completions.find((candidate) => candidate.studentNumber === session.studentNumber);
    const rewardAmount = completion
      ? await loadClasswordQuizRewardAmount(configuration, dateKey, session.studentNumber)
      : null;
    response.status(200).json(studentQuizState(dateKey, question, completion, rewardAmount));
    return;
  }
  if (getQueryString(request.query?.student) === '1') {
    // The student screen's board and quiz in one call and one database read.
    if (session.role !== 'student') throw new ClasswordApiError(403, 'STUDENT_REQUIRED');
    const dateKey = getRequestedDate(request, session);
    const read = await loadClasswordStudentRead(configuration, dateKey, session.studentNumber);
    const question = toClasswordQuizPrompt(read.customQuiz ?? getDailyClasswordQuizDefinition(dateKey));
    const completion = read.completions.find((candidate) => candidate.questionId === question.id && candidate.studentNumber === session.studentNumber);
    response.status(200).json({ board: read.board, quiz: studentQuizState(dateKey, question, completion, completion ? read.rewardAmount : null) });
    return;
  }
  if (getQueryString(request.query?.usedTopics) === '1') {
    requireTeacher(session);
    response.status(200).json(await loadClasswordUsedTopics(configuration));
    return;
  }
  const monthKey = getQueryString(request.query?.monthKey);
  if (monthKey !== null) {
    requireTeacher(session);
    if (!isClasswordMonthKey(monthKey)) throw new ClasswordApiError(400, 'INVALID_MONTH');
    response.status(200).json(await loadClasswordRounds(configuration, monthKey));
    return;
  }
  const dateKey = getRequestedDate(request, session);
  if (session.role === 'teacher' || isClasswordWeekday(getKoreanDateKey())) {
  }
  response.status(200).json(await loadClasswordBoard(configuration, dateKey));
};

const handlePost = async (
  request: ApiRequest,
  response: ApiResponse,
  configuration: ClasswordRepositoryConfiguration,
  session: DeviceSession,
): Promise<void> => {
  const action = parseAction(request.body);
  const raw = parseBody(request.body);
  if ((action.type === 'save_entry' || action.type === 'answer_quiz') && session.role === 'student') {
    if (raw.expectedStudentNumber === undefined && requiresStudentEditRevisions()) throw new ClasswordApiError(426, 'STORAGE_PROTOCOL_UPGRADE_REQUIRED');
    if (raw.expectedStudentNumber !== undefined && raw.expectedStudentNumber !== session.studentNumber) throw new ClasswordApiError(403, 'STUDENT_FORBIDDEN');
  }
  const transportReceipt = Object.entries(request.headers ?? {}).some(([key, value]) => key.toLowerCase() === 'x-storage-receipt' && value === '1')
    && (action.type === 'save_entry' || action.type === 'answer_quiz');
  if (transportReceipt && session.role !== 'student') throw new ClasswordApiError(403, 'STUDENT_REQUIRED');
  const transportHash = transportReceipt ? storagePayloadHash(action.type,
    Object.fromEntries(Object.entries(raw).filter(([key]) => !['action', 'requestId', 'protocolVersion'].includes(key)))) : undefined;
  const confirmTransportReceipt = async (): Promise<unknown | null> => {
    if (!transportHash || session.role !== 'student') return null;
    const receipt = await loadClasswordRequestReceipt(configuration, session.studentNumber, action.requestId);
    if (!receipt) return null;
    const expectedAction = action.type === 'answer_quiz' ? 'classword:complete_quiz' : 'classword:save_entry';
    if (receipt.action !== expectedAction || receipt.hashAlgorithm !== 'sha256-transport-v1' || receipt.payloadHash !== transportHash)
      throw new ClasswordApiError(409, 'STORAGE_REQUEST_REUSED');
    return receipt.result;
  };
  const confirmed = await confirmTransportReceipt();
  if (confirmed) { response.status(200).json(confirmed); return; }
  try {
  switch (action.type) {
    case 'save_entry': {
      if (session.role !== 'student') throw new ClasswordApiError(403, 'STUDENT_REQUIRED');
      assertClasswordParticipation(action.dateKey);
      await pruneExpiredEntries(configuration);
      const topicContext = await loadClasswordTopicContext(configuration, action.dateKey);
      const topic = topicContext.topic;
      if (action.expectedTopic !== undefined && action.expectedTopic !== topic) throw new ClasswordApiError(409, 'CLASSWORD_TOPIC_CHANGED');
      if (!topic.trim()) throw new ClasswordApiError(400, 'CLASSWORD_TOPIC_REQUIRED');
      const validation = validateClasswordWord(action.word, action.initial, topic);
      if (validation.ok === false) throw new ClasswordApiError(400, validation.code);
      const { entry, reward } = await saveClasswordEntry(configuration, {
        requestId: action.requestId,
        expectedRevision: action.expectedRevision,
        ...(transportHash ? { transportHash } : {}),
        ...(transportHash && action.expectedTopic !== undefined ? { expectedStoredTopic: topicContext.storedTopic } : {}),
        ...(action.entryId ? { entryId: action.entryId } : {}),
        dateKey: action.dateKey,
        initial: action.initial,
        word: validation.word,
        studentNumber: session.studentNumber,
      });
      response.status(200).json({ entry, ...reward });
      return;
    }
    case 'delete_entry':
      if (session.role === 'student') assertClasswordParticipation(getKoreanDateKey());
      await pruneExpiredEntries(configuration);
      await deleteClasswordEntry(
        configuration,
        action.entryId,
        session.role === 'student' ? session.studentNumber : null,
        session.role === 'student' ? getKoreanDateKey() : null,
        action.requestId,
      );
      response.status(200).json({ deleted: true });
      return;
    case 'answer_quiz': {
      if (session.role !== 'student') throw new ClasswordApiError(403, 'STUDENT_REQUIRED');
      assertClasswordParticipation(action.dateKey);
      const resolved = await loadResolvedQuiz(configuration, action.dateKey);
      const question = toClasswordQuizPrompt(resolved.question);
      if (action.expectedQuestionId !== undefined && action.expectedQuestionId !== question.id)
        throw new ClasswordApiError(409, 'CLASSWORD_QUIZ_CHANGED');
      const existingCompletions = await loadClasswordQuizCompletions(
        configuration,
        action.dateKey,
        question.id,
      );
      const existingCompletion = existingCompletions.find(
        (completion) => completion.studentNumber === session.studentNumber,
      );
      if (!existingCompletion && !isClasswordQuizDefinitionAnswerCorrect(resolved.question, action.answer)) {
        response.status(200).json({
          correct: false,
          state: {
            dateKey: action.dateKey,
            question,
            completed: false,
            completedAt: null,
            rewardAmount: null,
          },
        });
        return;
      }
      const { completion, reward } = await saveClasswordQuizCompletion(
        configuration,
        action.dateKey,
        question.id,
        session.studentNumber,
        action.requestId,
        question,
        transportHash,
        transportHash && action.expectedQuestionId !== undefined ? resolved.source === 'teacher' ? question.id : null : undefined,
      );
      response.status(200).json({
        correct: true,
        ...reward,
        state: {
          dateKey: action.dateKey,
          question,
          completed: true,
          completedAt: completion.completedAt,
          rewardAmount: reward.rewardAmount,
        },
      });
      return;
    }
    case 'save_quiz': {
      requireTeacher(session);
      const question = buildTeacherClasswordQuiz(
        action.input,
        `teacher-${action.input.dateKey}-${action.requestId}`,
      );
      await saveClasswordQuizDefinition(configuration, action.input.dateKey, question, action.requestId);
      response.status(200).json({ saved: true });
      return;
    }
    case 'delete_quiz':
      requireTeacher(session);
      await deleteClasswordQuizDefinition(configuration, action.dateKey, action.requestId);
      response.status(200).json({ deleted: true });
      return;
    case 'save_topic':
      requireTeacher(session);
      await pruneExpiredEntries(configuration);
      await saveClasswordTopic(configuration, action.dateKey, action.topic, action.requestId);
      response.status(200).json({ saved: true });
      return;
    case 'delete_date_entries':
      requireTeacher(session);
      await pruneExpiredEntries(configuration);
      await deleteClasswordDateEntries(configuration, action.dateKey, action.requestId);
      response.status(200).json({ deleted: true });
      return;
  }
  } catch (error) {
    if (transportHash && (error instanceof ClasswordScheduleError
      || (error instanceof ClasswordApiError || error instanceof ClasswordRepositoryError)
      && [400, 403, 409, 422].includes(error.status) && error.code !== 'STORAGE_REQUEST_REUSED')) {
      let receiptResult;
      try { receiptResult = await confirmTransportReceipt(); }
      catch (confirmationError) {
        if (confirmationError instanceof ClasswordApiError && confirmationError.code === 'STORAGE_REQUEST_REUSED') throw confirmationError;
        throw new ClasswordRepositoryError(502, 'CLASSWORD_CONFIRMATION_UNAVAILABLE');
      }
      if (receiptResult) { response.status(200).json(receiptResult); return; }
    }
    throw error;
  }
};

export default async function handler(request: ApiRequest, response: ApiResponse) {
  response.setHeader('Cache-Control', 'no-store');
  const configuration = getConfiguration();
  if (!configuration) {
    response.status(503).json({ error: 'CLASSWORD_NOT_CONFIGURED' });
    return;
  }
  const session = getDeviceSession(request.headers, configuration.sessionSecret);
  if (!session) {
    response.status(401).json({ error: 'DEVICE_REGISTRATION_REQUIRED' });
    return;
  }
  if (request.method !== 'GET' && isCrossSiteRequest(request.headers)) {
    response.status(403).json({ error: 'CROSS_SITE_REQUEST_BLOCKED' });
    return;
  }
  if (request.method !== 'GET') {
    const rateLimit = consumeRequestRateLimit('classword-write', request.headers, session.role === 'student' ? session.studentNumber : 0);
    if (!rateLimit.allowed) {
      response.setHeader('Retry-After', String(rateLimit.retryAfterSeconds));
      response.status(429).json({ error: 'TOO_MANY_REQUESTS' });
      return;
    }
  }
  try {
    if (request.method === 'GET') {
      await handleGet(request, response, configuration, session);
      return;
    }
    if (request.method === 'POST') {
      await handlePost(request, response, configuration, session);
      return;
    }
    response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  } catch (error) {
    if (error instanceof ClasswordScheduleError) {
      response.status(error.code === 'CLASSWORD_INVALID_DATE' ? 400 : 403).json({ error: error.code });
      return;
    }
    if (error instanceof ClasswordApiError || error instanceof ClasswordRepositoryError) {
      if (error.status >= 500) {
        console.error('Failed to handle classword request.', { route: '/api/classword', status: error.status, code: error.code });
      }
      response.status(error.status).json({ error: error.code });
      return;
    }
    console.error('Failed to handle classword request.', { route: '/api/classword', status: 500, code: 'CLASSWORD_REQUEST_FAILED' });
    response.status(500).json({ error: 'CLASSWORD_REQUEST_FAILED' });
  }
}
