"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";
import { inputClass } from "./ui";

export function AccountField({ type, ...props }: ComponentProps<"input">) {
  const password = type === "password";
  const Icon = password ? LockKeyhole : type === "email" ? Mail : UserRound;
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Icon size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-zinc-400" aria-hidden />
      <input type={password && show ? "text" : type} {...props} className={inputClass(false, password ? "pl-10 pr-11" : "pl-10")} />
      {password && (
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}
          aria-controls={props.id} className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-xl text-zinc-500 hover:text-[var(--ink)] dark:text-zinc-400">
          {show ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      )}
    </div>
  );
}
