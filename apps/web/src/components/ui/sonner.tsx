"use client";

import {
  CheckCircledIcon as CircleCheckIcon,
  InfoCircledIcon as InfoIcon,
  UpdateIcon as Loader2Icon,
  CrossCircledIcon as OctagonXIcon,
  ExclamationTriangleIcon as TriangleAlertIcon,
} from "@radix-ui/react-icons"
import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--ink)",
          "--normal-text": "#ffffff",
          "--normal-border": "var(--ink)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        style: { fontFamily: "inherit", fontSize: 16, fontWeight: 600 },
        actionButtonStyle: { background: "var(--coral)", color: "var(--ink)", fontWeight: 700, borderRadius: 999, height: 36, paddingInline: 16 },
      }}
      {...props}
    />
  )
}

export { Toaster }
