"use client";

// Registers the Ankihon Kohaku web components (khk-button, khk-textfield).
// Browser only: Stencil's loader needs a real document, which the static
// export's prerendering does not have.
if (typeof window !== "undefined") {
  void import("@add-le/ankihon-kohaku");
}

export default function Kohaku() {
  return null;
}
