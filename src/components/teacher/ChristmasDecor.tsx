function Bow() {
  return (
    <g stroke="#912437" strokeWidth="3" strokeLinejoin="round" fill="#d93943">
      <path d="M48 37 20 66l15-1 5 9 12-32 10 32 6-10 14 2-28-29Z" />
      <path d="M50 34Q6-5 5 28T14 57Q31 55 50 42Q97 76 95 37T80 14Q70 16 50 34Z" />
      <path d="m26 31 21 7-22 6m49-13-21 7 22 6" fill="#a31c37" stroke="none" />
      <circle cx="50" cy="38" r="12" fill="#ffd574" />
    </g>
  );
}

export function ChristmasWreath() {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 200" className="winter-earmuffs-overlay">
      {[-1, 1].map(side => (
        <g key={side} transform={`translate(100 100) scale(${side} 1)`}>
          {Array.from({ length: 15 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 4}) translate(0 -98)`}>
              <path d="M-3 0Q2-8 11-6Q7 1-3 0" fill="#175744" />
              <path d="M-3 0Q5-2 10 5Q1 7-3 0" fill="#38815c" />
              {i % 3 === 2 && <circle r="2.7" fill={i % 2 ? '#ffd776' : '#d63641'} stroke="#fff3d2" strokeWidth=".5" />}
            </g>
          ))}
        </g>
      ))}
      <g transform="translate(80 -11) scale(.4)"><Bow /></g>
    </svg>
  );
}

const bulbs = ['#eb5251', '#ffce62', '#4d9874', '#fff2c4'];
export function ChristmasLights() {
  return (
    <svg className="christmas-lights" viewBox="0 0 1280 64" preserveAspectRatio="none">
      {Array.from({ length: 5 }, (_, i) => (
        <g key={i} transform={`translate(${256 * i} -2)`}>
          <path d="M0 0Q128 70 256 0" stroke="#235b48" strokeWidth="3" fill="none" />
          {Array.from({ length: 9 }, (_, j) => {
            const t = (j + .5) / 9;
            const color = bulbs[(i + j) % bulbs.length];
            return (
              <g key={j} transform={`translate(${256 * t} ${140 * t * (1 - t)}) rotate(${15 - t * 30})`}>
                <rect x="-3" width="6" height="7" fill="#285a48" />
                <ellipse cy="13" rx="5" ry="8" fill={color} stroke="#fff9d9" strokeWidth="1.5" />
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

export function ChristmasTrees() {
  return (
    <g>
      {[[84, 243, 1], [154, 235, .57], [691, 224, .72], [1180, 245, .95]].map(([x, y, scale]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}>
          <ellipse rx="58" ry="7" fill="#b9cec9" opacity=".55" />
          <path d="M-9 0V-40H9V0Z" fill="#8d5540" />
          <path d="M0-132L-65-18Q0 0 65-18Z" fill="#195844" />
          <path d="M0-154L-52-55Q0-36 52-55Z" fill="#267557" />
          <path d="M0-173L-38-90Q0-76 38-90Z" fill="#398564" />
          <path d="M-32-95Q0-76 32-95M-45-60Q0-39 45-60M-58-24Q0-6 58-24" fill="none" stroke="#fff9e9" strokeWidth="6" strokeLinecap="round" />
          {[[-8,-128],[15,-105],[-22,-74],[10,-66],[35,-38],[-33,-34],[0,-31]].map(([cx,cy], i) =>
            <circle key={cx} cx={cx} cy={cy} r="6" fill={i % 2 ? '#ffcf60' : '#ed504b'} stroke="#fff2cd" strokeWidth="2" />)}
          <path d="M0-193L6-180L21-178L10-167L13-153L0-160L-13-153L-10-167L-21-178L-6-180Z" fill="#ffc958" stroke="#fff4ce" strokeWidth="3" />
        </g>
      ))}
    </g>
  );
}
