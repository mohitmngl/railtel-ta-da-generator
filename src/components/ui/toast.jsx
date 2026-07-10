"use client"

import * as React from "react"
import { toast as sonnerToast } from "sonner"

export function useToastHandler() {
  const showToast = React.useCallback((props) => {
    const { title, description, variant = "default" } = props

    sonnerToast[variant === "success" ? "success" : variant === "error" ? "error" : variant === "warning" ? "warning" : "message"](
      title || "",
      {
        description: description || "",
        duration: 4000,
        style: {
          fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
        },
      }
    )
  }, [])

  return { showToast }
}
