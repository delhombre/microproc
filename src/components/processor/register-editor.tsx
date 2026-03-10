import { useEffect, useRef, useState } from "react";
import { LH } from "./constants";

export function RegisterEditor({
  x,
  y,
  width,
  initialValue,
  onSubmit,
  onCancel,
}: {
  x: number;
  y: number;
  width: number;
  initialValue: string;
  onSubmit: (value: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      onSubmit(value);
    } else if (e.key === "Escape") {
      onCancel();
    }
  };

  return (
    <foreignObject x={x} y={y} width={width} height={LH}>
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value.toUpperCase())}
        onKeyDown={handleKeyDown}
        onBlur={() => onSubmit(value)}
        maxLength={4}
        style={{
          width: "100%",
          height: "100%",
          border: "2px solid #7c3aed",
          borderRadius: 6,
          background: "#ede9fe",
          color: "#1a1c20",
          fontFamily: "var(--font-mono)",
          fontSize: 12,
          fontWeight: 600,
          textAlign: "center",
          outline: "none",
          padding: 0,
        }}
      />
    </foreignObject>
  );
}
