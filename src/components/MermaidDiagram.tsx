"use client";

import { useEffect, useId, useState } from "react";

export function MermaidDiagram({ chart }: { chart: string }) {
  const reactId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [svg, setSvg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function render() {
      try {
        const { default: mermaid } = await import("mermaid");
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "base",
          themeVariables: {
            primaryColor: "#f6eee6",
            primaryTextColor: "#202624",
            primaryBorderColor: "#a94a2c",
            lineColor: "#69736f",
            fontFamily: "Geist, system-ui, sans-serif",
          },
        });
        const result = await mermaid.render(`meetingMocker${reactId}`, chart);
        if (active) {
          setSvg(result.svg);
          setError("");
        }
      } catch (reason) {
        if (active) {
          setSvg("");
          setError(
            reason instanceof Error ? reason.message : "Navigation diagram failed to render.",
          );
        }
      }
    }

    void render();
    return () => {
      active = false;
    };
  }, [chart, reactId]);

  if (error) {
    return (
      <div className="inline-error" role="alert">
        {error}
      </div>
    );
  }
  if (!svg) {
    return <div className="diagram-skeleton" aria-label="Rendering navigation diagram" />;
  }
  return (
    <div
      className="mermaid-diagram"
      aria-label="Generated page navigation diagram"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
