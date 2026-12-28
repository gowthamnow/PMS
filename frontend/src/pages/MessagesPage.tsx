import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { Conversation } from '../types';
import { Avatar } from '../components/ui/Avatar';
import { MentionTextarea } from '../components/ui/MentionTextarea';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { formatRelativeTime } from '../lib/utils';
import {
  Send,
  MessageSquare,
  Hash,
  Search,
  Users,
  ArrowLeft,
} from 'lucide-react';
import toast from 'react-hot-toast';

export const MessagesPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [inputText, setInputText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // 1. Fetch Conversations
  const { data: conversations = [], isLoading: isLoadingConversations } = useQuery({
    queryKey: ['messages', 'conversations'],
    queryFn: () => api.messages.getConversations(),
    refetchInterval: 5000,
  });

  // Select first conversation by default once loaded and keep metadata synced
  useEffect(() => {
    if (!selectedConversation && conversations.length > 0) {
      setSelectedConversation(conversations[0]);
    } else if (selectedConversation) {
      const updated = conversations.find((c) => c.id === selectedConversation.id);
      if (updated && updated !== selectedConversation) {
        setSelectedConversation(updated);
      }
    }
  }, [conversations, selectedConversation]);

  // 2. Fetch Active Conversation Messages
  const { data: messages = [], isLoading: isLoadingMessages } = useQuery({
    queryKey: [
      'messages',
      'thread',
      selectedConversation?.project_id,
      selectedConversation?.recipient_id,
    ],
    queryFn: () => {
      if (!selectedConversation) return [];
      return api.messages.getMessages({
        project_id: selectedConversation.project_id || undefined,
        recipient_id: selectedConversation.recipient_id || undefined,
        limit: 100,
      });
    },
    enabled: !!selectedConversation,
    refetchInterval: 3000,
  });

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, selectedConversation?.id]);

  // 3. Send Message Mutation
  const sendMutation = useMutation({
    mutationFn: (content: string) =>
      api.messages.sendMessage({
        content,
        project_id: selectedConversation?.project_id,
        recipient_id: selectedConversation?.recipient_id,
      }),
    onSuccess: () => {
      setInputText('');
      queryClient.invalidateQueries({
        queryKey: [
          'messages',
          'thread',
          selectedConversation?.project_id,
          selectedConversation?.recipient_id,
        ],
      });
      queryClient.invalidateQueries({ queryKey: ['messages', 'conversations'] });
    },
    onError: () => {
      toast.error('Failed to send message.');
    },
  });

  const handleSend = () => {
    if (!inputText.trim() || sendMutation.isPending) return;
    sendMutation.mutate(inputText.trim());
  };

  const handleSelectConversation = (conv: Conversation) => {
    setSelectedConversation(conv);
    setMobileShowThread(true);
  };

  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const channelConversations = filteredConversations.filter((c) => c.type === 'channel');
  const directConversations = filteredConversations.filter((c) => c.type === 'direct');

  // Render text with styled @mentions tuned for both sent and received bubbles
  const renderFormattedContent = (content: string, isSelf: boolean) => {
    const parts = content.split(/(@\w+)/g);
    return parts.map((part, i) => {
      if (part.startsWith('@')) {
        return (
          <span
            key={i}
            className={
              isSelf
                ? 'font-semibold bg-white/20 text-white px-1 py-0.5 rounded'
                : 'font-semibold text-copper-700 bg-copper-50 px-1 py-0.5 rounded border border-copper-200/50 dark:border-copper-500/30'
            }
          >
            {part}
          </span>
        );
      }
      return part;
    });
  };

  return (
    <div className="h-[calc(100vh-112px)] min-h-[520px] flex flex-col gap-3">
      {/* Page Header */}
      <div className="flex items-center justify-between pb-3.5 border-b border-border shrink-0">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary tracking-tight">
            Team Communications
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Direct messaging, project team channels, and engineer @mentions.
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono text-text-muted tabular-nums">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface border border-border">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {conversations.length} threads
          </span>
        </div>
      </div>

      {/* Main Two-Pane Chat Container */}
      <div className="flex-1 min-h-0 flex bg-surface border border-border rounded-xl shadow-card overflow-hidden">
        {/* Left Pane: Conversations & Channels */}
        <aside
          className={`w-full md:w-72 lg:w-80 shrink-0 border-r border-border flex flex-col bg-surface-subtle/40 ${
            mobileShowThread ? 'hidden md:flex' : 'flex'
          }`}
        >
          {/* Search Bar */}
          <div className="p-3 border-b border-border bg-surface">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search teammates or channels..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full h-8 pl-8 pr-3 text-xs bg-surface-subtle border border-border rounded-md text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-copper-500/20 focus:border-copper-600 focus:bg-surface transition-colors"
              />
            </div>
          </div>

          {/* Conversations List */}
          <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-4">
            {isLoadingConversations ? (
              <div className="p-8 flex justify-center">
                <Spinner size="sm" />
              </div>
            ) : (
              <>
                {/* Channels */}
                {channelConversations.length > 0 && (
                  <div className="flex flex-col gap-0.5">
                    <span className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-text-muted uppercase">
                      Project Channels
                    </span>
                    {channelConversations.map((conv) => {
                      const isSelected = selectedConversation?.id === conv.id;
                      return (
                        <button
                          key={conv.id}
                          type="button"
                          onClick={() => handleSelectConversation(conv)}
                          className={`w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-2.5 transition-colors border ${
                            isSelected
                              ? 'bg-copper-50 border-copper-200/70 dark:border-copper-500/30 text-copper-800'
                              : 'border-transparent hover:bg-surface-hover text-text-secondary hover:text-text-primary'
                          }`}
                        >
                          <div
                            className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 border ${
                              isSelected
                                ? 'bg-surface border-copper-200/70 dark:border-copper-500/30 text-copper-700'
                                : 'bg-surface border-border text-text-muted'
                            }`}
                          >
                            <Hash className="w-3.5 h-3.5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-xs truncate ${
                                  isSelected ? 'font-semibold text-copper-800' : 'font-medium text-text-primary'
                                }`}
                              >
                                {conv.title}
                              </span>
                              {conv.unread_count > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-copper-600 text-white font-mono text-[10px] font-semibold leading-none tabular-nums">
                                  {conv.unread_count}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-text-muted truncate mt-0.5">
                              {conv.last_message || 'No messages yet'}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Direct Messages */}
                <div className="flex flex-col gap-0.5">
                  <span className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-text-muted uppercase flex items-center justify-between">
                    <span>Direct Messages</span>
                    <Users className="w-3 h-3 text-text-muted" />
                  </span>

                  {directConversations.length === 0 ? (
                    <span className="px-2.5 py-3 text-xs text-text-muted">
                      No matching team members.
                    </span>
                  ) : (
                    directConversations.map((conv) => {
                      const isSelected = selectedConversation?.id === conv.id;
                      return (
                        <button
                          key={conv.id}
                          type="button"
                          onClick={() => handleSelectConversation(conv)}
                          className={`w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-2.5 transition-colors border ${
                            isSelected
                              ? 'bg-copper-50 border-copper-200/70 dark:border-copper-500/30 text-copper-800'
                              : 'border-transparent hover:bg-surface-hover text-text-secondary hover:text-text-primary'
                          }`}
                        >
                          <Avatar
                            name={conv.title}
                            src={conv.avatar_url}
                            size="sm"
                            status="online"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-xs truncate ${
                                  isSelected ? 'font-semibold text-copper-800' : 'font-medium text-text-primary'
                                }`}
                              >
                                {conv.title}
                              </span>
                              {conv.unread_count > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-copper-600 text-white font-mono text-[10px] font-semibold leading-none tabular-nums">
                                  {conv.unread_count}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-text-muted truncate mt-0.5">
                              {conv.last_message || 'Start a conversation'}
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>
        </aside>

        {/* Right Pane: Active Thread Chat */}
        <section
          className={`flex-1 min-w-0 flex flex-col bg-surface ${
            mobileShowThread ? 'flex' : 'hidden md:flex'
          }`}
        >
          {selectedConversation ? (
            <>
              {/* Thread Header */}
              <div className="px-4 sm:px-5 py-3 border-b border-border flex items-center justify-between bg-surface shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    className="md:hidden p-1.5 -ml-1.5 rounded-md text-text-muted hover:text-text-primary hover:bg-surface-hover"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  {selectedConversation.type === 'channel' ? (
                    <div className="w-8 h-8 rounded-lg bg-copper-50 border border-copper-200/60 dark:border-copper-500/30 flex items-center justify-center text-copper-700 shrink-0">
                      <Hash className="w-4 h-4" />
                    </div>
                  ) : (
                    <Avatar
                      name={selectedConversation.title}
                      src={selectedConversation.avatar_url}
                      size="sm"
                      status="online"
                    />
                  )}
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-text-primary flex items-center gap-2 truncate">
                      <span className="truncate">{selectedConversation.title}</span>
                      {selectedConversation.type === 'direct' && (
                        <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
                          Online
                        </span>
                      )}
                    </h2>
                    <p className="text-[11px] text-text-muted truncate">
                      {selectedConversation.subtitle || 'Engineering Workspace Thread'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Messages Body */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 flex flex-col gap-3.5 bg-surface-subtle/30">
                {isLoadingMessages ? (
                  <div className="m-auto text-center">
                    <Spinner size="md" />
                    <p className="text-xs text-text-muted mt-2">Loading message stream...</p>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="m-auto text-center max-w-xs py-8">
                    <div className="w-11 h-11 rounded-lg bg-surface border border-border flex items-center justify-center mx-auto mb-3 text-text-muted">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm font-semibold text-text-primary">No messages yet</h3>
                    <p className="text-xs text-text-secondary mt-1 leading-relaxed">
                      Start the conversation or type <span className="font-mono text-copper-700">@</span> to mention a teammate.
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isSelf = msg.sender_id === currentUser?.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex items-start gap-2.5 max-w-[85%] sm:max-w-[75%] ${
                          isSelf ? 'self-end flex-row-reverse' : 'self-start'
                        }`}
                      >
                        <Avatar
                          name={msg.sender?.full_name || 'Team Member'}
                          src={msg.sender?.avatar_url}
                          size="xs"
                          className="mt-0.5"
                        />
                        <div className={`flex flex-col min-w-0 ${isSelf ? 'items-end' : 'items-start'}`}>
                          <div className="flex items-center gap-1.5 mb-1 text-[10px] text-text-muted">
                            <span className="font-medium text-text-secondary">
                              {isSelf ? 'You' : msg.sender?.full_name || 'Team Member'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatRelativeTime(msg.created_at)}
                            </span>
                          </div>

                          <div
                            className={`px-3.5 py-2.5 rounded-xl text-xs leading-relaxed whitespace-pre-wrap break-words shadow-subtle ${
                              isSelf
                                ? 'bg-copper-600 text-white rounded-tr-sm'
                                : 'bg-surface border border-border text-text-primary rounded-tl-sm'
                            }`}
                          >
                            {renderFormattedContent(msg.content, isSelf)}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input Box with @ Mention Autocomplete */}
              <div className="p-3.5 border-t border-border bg-surface flex flex-col gap-2 shrink-0">
                <MentionTextarea
                  placeholder={`Message ${selectedConversation.title} (type @ to mention a teammate)...`}
                  value={inputText}
                  onValueChange={setInputText}
                  rows={2}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] text-text-muted hidden sm:inline">
                    <kbd className="px-1.5 py-0.5 bg-surface-subtle border border-border rounded font-mono text-[10px]">
                      Enter
                    </kbd>{' '}
                    to send ·{' '}
                    <kbd className="px-1.5 py-0.5 bg-surface-subtle border border-border rounded font-mono text-[10px]">
                      Shift+Enter
                    </kbd>{' '}
                    for new line
                  </span>
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Send className="w-3.5 h-3.5" />}
                    disabled={!inputText.trim() || sendMutation.isPending}
                    isLoading={sendMutation.isPending}
                    onClick={handleSend}
                    className="ml-auto"
                  >
                    Send Message
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="m-auto text-center px-6">
              <div className="w-11 h-11 rounded-lg bg-surface-subtle border border-border flex items-center justify-center mx-auto mb-3 text-text-muted">
                <MessageSquare className="w-5 h-5" />
              </div>
              <p className="text-xs text-text-secondary">
                Select a conversation or channel to begin messaging.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default MessagesPage;
