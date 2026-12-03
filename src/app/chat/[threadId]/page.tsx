'use client';

import { useParams } from 'next/navigation';
import React from 'react';
import { FullChatView } from '../../../components/chat/FullChatView';

export default function ChatThreadPage() {
  const params = useParams();
  const threadId = params?.threadId as string;
  return <FullChatView initialThreadId={threadId} />;
}
