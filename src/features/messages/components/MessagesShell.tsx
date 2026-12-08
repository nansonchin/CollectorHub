"use client"
import { usePathname } from "next/navigation";
import { ReactNode } from "react";

export function MessageShell({
    list,children
}:{
    list:ReactNode,
    children:ReactNode
}){
    const pathname= usePathname()
    const inThread = pathname !=="/message"
    return(
        <div className="grid gap-6 lg:grid-cols=[340px_minmax(0,1fr)] lg:items-start">
            <aside aria-label="Conversations" className={`${inThread?  "block":"hidden:lg-block"} lg:sticky lg:top-4 lg:max-h[calc(100vh - 2rem)] lg:overflow-y-auto`}>
                {list}
            </aside>
            <div className={`${inThread? "block":"hidden:lg:block"} min-w-0`}>
                {children}
            </div>
        </div>
    )
}