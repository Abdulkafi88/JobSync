import { LEVELS, levelOf, middleOf } from "@/lib/levels";

interface StackProps {
  /** How many sheets are in the stack */
  sheets: number;
  /** How many of them are in color, counted from the bottom */
  lit: number;
  /** Shows the level names beside the stack, with the one for this score marked */
  score?: number;
}

const STEP = 13;

/** The flat version of the 3D stack: each lit sheet is one point */
export const Stack = ({ sheets, lit, score }: StackProps) => (
  <svg className="stack" viewBox={`${score === undefined ? 0 : -190} 0 ${score === undefined ? 400 : 590} ${150 + sheets * STEP}`} aria-hidden="true">
    {Array.from({ length: sheets }, (_, index) => {
      const x = Math.sin(index * 7.3) * 7;
      const y = (sheets - index) * STEP;
      return (
        <g key={index} className={index < lit ? `on c${index % 3}` : "off"} transform={`translate(${x} ${y})`}>
          <path className="edge" d="M12 66 200 134 388 66v7L200 141 12 73z" />
          <path className="face" d="M12 66 200 0 388 66 200 134z" />
        </g>
      );
    })}
    {score !== undefined &&
      LEVELS.map(({ name }, level) => {
        const y = (sheets - (middleOf(level) / 100) * sheets) * STEP + 76;
        const now = level === levelOf(score);
        return (
          <g key={name} className={now ? "level now" : "level"}>
            <rect x={-34 - name.length * 10.5} y={y - 17} width={24 + name.length * 10.5} height="34" rx="6" />
            <text x="-22" y={y + 7} textAnchor="end">
              {name}
            </text>
          </g>
        );
      })}
  </svg>
);
