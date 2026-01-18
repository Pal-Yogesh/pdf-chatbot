"use client"

import { Button } from "@/components/ui/button"
import { MessageSquare } from "lucide-react"

interface ConversationListProps {
  conversations: any[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function ConversationList({ conversations, selectedId, onSelect }: ConversationListProps) {
  if (conversations.length === 0) {
    return <p className="text-xs text-muted-foreground text-center py-4 px-2">No conversations yet</p>
  }

  return (
    <div className="p-2 space-y-1">
      {conversations.map((conv) => (
        <Button
          key={conv.id}
          variant={selectedId === conv.id ? "default" : "ghost"}
          className="w-full justify-start gap-2 text-sm"
          onClick={() => onSelect(conv.id)}
        >
          <MessageSquare className="w-4 h-4 flex-shrink-0" />
          <span className="truncate">{conv.title}</span>
        </Button>
      ))}
    </div>
  )
}
