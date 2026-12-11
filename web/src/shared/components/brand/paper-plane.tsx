type PaperPlaneProps = {
  strokeWidth: number;
};

export function PaperPlane({ strokeWidth }: PaperPlaneProps) {
  return (
    <g
      className="stroke-navy"
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M34 50 L42 73 L55 62 Z" className="fill-brand-100" />
      <path d="M30 31 L106 18 L58 63 L34 50 Z" className="fill-background" />
      <path d="M12 15 L106 18 L30 31 Z" className="fill-brand-100" />
      <path d="M4 42 L30 31 L48 57 Z" className="fill-primary" />
    </g>
  );
}
