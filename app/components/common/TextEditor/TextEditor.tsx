import { useEffect, useRef, useState } from "react";
// import FallbackComponent from "~/utils/fallback";
import { ClientOnly } from "remix-utils/client-only";
import "react-quill/dist/quill.snow.css";
import { type ReactQuillProps } from "react-quill";

import "./styles.css";

export function TextEditor(props: ReactQuillProps) {
  const [Quill, setQuill] = useState<any>(null);

  const flag = useRef(true);

  useEffect(() => {
    if (typeof window !== "undefined") {
      import("react-quill")
        .then((QuillModule) => {
          if (QuillModule && QuillModule.default) {
            setQuill(() => QuillModule.default);
            setTimeout(() => (flag.current = false), 500);
          } else {
            console.error("React Quill module or default export not found");
          }
        })
        .catch((error) => console.error("Failed to load react-quill", error));
    }
  }, []);

  return (
    <ClientOnly fallback={<div></div>}>
      {() =>
        Quill ? (
          <Quill
            {...props}
            onChange={(value: string) => {
              if (flag.current) return;
              if (props.onChange) props.onChange(value);
            }}
          />
        ) : (
          <div>Loading editor...</div>
        )
      }
    </ClientOnly>
  );
}
