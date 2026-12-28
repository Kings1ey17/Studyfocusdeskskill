// Each digit occupies six dials. A segment connects two neighbouring spindles.
const segments = [
  [0, 1, 2, 4, 5, 6], // 0
  [2, 5],
  [0, 2, 3, 4, 6],
  [0, 2, 3, 5, 6],
  [1, 2, 3, 5],
  [0, 1, 3, 5, 6],
  [0, 1, 3, 4, 5, 6],
  [0, 2, 5],
  [0, 1, 2, 3, 4, 5, 6],
  [0, 1, 2, 3, 5, 6],
];

const connections = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [2, 4],
  [3, 5],
  [4, 5],
];
const dialHands = segments.map((digit) => {
  const hands = Array.from({ length: 6 }, () => [] as number[]);
  for (const segment of digit) {
    const [from, to] = connections[segment];
    const angle = to - from === 1 ? 0 : 90;
    hands[from].push(angle);
    hands[to].push(angle + 180);
  }
  return hands;
});

export function DialClock({ time }: { time: string }) {
  const separators = time.split(':').length - 1;
  const width = (time.length - separators) * 70 + separators * 16;
  let offset = 0;
  return (
    <svg viewBox={`0 0 ${width} 96`} className="dial-clock" aria-hidden="true">
      {Array.from(time, (char, i) => {
        const x = offset;
        offset += char === ':' ? 16 : 70;
        if (char === ':') {
          return (
            <g key={i} fill="currentColor">
              <circle cx={x + 8} cy="33" r="3" />
              <circle cx={x + 8} cy="63" r="3" />
            </g>
          );
        }
        return (
          <g key={i} transform={`translate(${x} 0)`}>
            {dialHands[Number(char)].map((hands, index) => (
              <g
                key={index}
                transform={`translate(${19 + (index % 2) * 32} ${16 + Math.floor(index / 2) * 32})`}
              >
                <circle r="15.3" stroke="#a8abb2" strokeWidth=".65" fill="none" />
                {[0, 1, 2].map((hand) => (
                  <path
                    key={hand}
                    d="M 0 0 H 14"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    style={{
                      opacity: hand < hands.length ? 1 : !hands.length && hand === 0 ? 0.15 : 0,
                      transform: `rotate(${hands[hand] ?? 135}deg)`,
                    }}
                  />
                ))}
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
