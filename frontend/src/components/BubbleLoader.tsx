// speech bubble that rocks with bouncing dots while stuff loads
export function BubbleLoader({ label }: { label: string }) {
  return (
    <div className="bubble-loader" role="status">
      <span className="bubble-loader__bubble" aria-hidden="true">
        <i /><i /><i />
      </span>
      <span className="bubble-loader__label">{label}</span>
    </div>
  );
}
