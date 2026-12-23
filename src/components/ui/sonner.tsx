import { Toaster as Sonner, type ToasterProps } from "sonner";

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      position="top-center"
      offset={{ top: 68 }}
      toastOptions={{ classNames: { toast: "!bg-[#0b0e18] !border-hairline-2 !text-ink !font-sans", description: "!text-ink-2" } }}
      {...props}
    />
  );
}
