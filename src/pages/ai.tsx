import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Send, Cpu, ImageIcon, Eye, Mic, RotateCcw, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface AiModel {
  id: string; name: string; provider: string; type: string; contextWindow: number;
}
interface Message { role: 'user' | 'assistant'; content: string; }
interface AiRequest {
  id: string; type: string; model: string; status: string; durationMs: number | null; createdAt: string;
}

export default function AiPage() {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [model, setModel] = useState('gpt-4o-mini');
  const [imagePrompt, setImagePrompt] = useState('');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: models = [] } = useQuery<AiModel[]>({
    queryKey: ['ai-models'],
    queryFn: () => api.get('/api/ai/models'),
  });

  const { data: requests = [] } = useQuery<AiRequest[]>({
    queryKey: ['ai-requests'],
    queryFn: () => api.get('/api/ai/requests?limit=20'),
    refetchInterval: 10000,
  });

  const chatMutation = useMutation({
    mutationFn: (body: { messages: Message[]; model: string }) =>
      api.post<{ content: string; model: string }>('/api/ai/chat', body),
    onSuccess: (data) => {
      setMessages(prev => [...prev, { role: 'assistant', content: data.content }]);
      queryClient.invalidateQueries({ queryKey: ['ai-requests'] });
    },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const imageMutation = useMutation({
    mutationFn: (body: { prompt: string; model: string }) =>
      api.post<{ url: string }>('/api/ai/image', body),
    onSuccess: (data) => {
      setGeneratedImage(data.url);
      queryClient.invalidateQueries({ queryKey: ['ai-requests'] });
    },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const queryClient = useQueryClient();

  const chatModels = models.filter(m => m.type === 'chat');
  const imageModels = models.filter(m => m.type === 'image');

  const sendChat = () => {
    if (!input.trim() || chatMutation.isPending) return;
    const next: Message[] = [...messages, { role: 'user', content: input }];
    setMessages(next);
    setInput('');
    chatMutation.mutate({ messages: next, model });
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatMutation.isPending]);

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div>
        <h1 className="text-xl font-bold text-white">AI Playground</h1>
        <p className="text-sm text-white/40 mt-0.5">Run real AI inference via the Sprinkle gateway</p>
      </div>

      <Tabs defaultValue="chat">
        <TabsList className="bg-white/5 border border-white/10">
          <TabsTrigger value="chat" className="data-[state=active]:bg-[#a8ff3e]/10 data-[state=active]:text-[#a8ff3e]">
            <Cpu className="w-3.5 h-3.5 mr-1.5" /> Chat
          </TabsTrigger>
          <TabsTrigger value="image" className="data-[state=active]:bg-[#a8ff3e]/10 data-[state=active]:text-[#a8ff3e]">
            <ImageIcon className="w-3.5 h-3.5 mr-1.5" /> Image
          </TabsTrigger>
          <TabsTrigger value="history" className="data-[state=active]:bg-[#a8ff3e]/10 data-[state=active]:text-[#a8ff3e]">
            <Clock className="w-3.5 h-3.5 mr-1.5" /> History
          </TabsTrigger>
        </TabsList>

        {/* Chat tab */}
        <TabsContent value="chat" className="mt-4">
          <div className="bg-[#111] border border-white/5 rounded-xl flex flex-col h-[520px]">
            {/* Model selector */}
            <div className="flex items-center gap-2 p-3 border-b border-white/5">
              <Select value={model} onValueChange={setModel}>
                <SelectTrigger className="w-48 bg-white/5 border-white/10 text-white h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#1a1a1a] border-white/10">
                  {chatModels.map(m => (
                    <SelectItem key={m.id} value={m.id} className="text-white text-xs">
                      {m.name} <span className="text-white/30 ml-1">· {m.provider}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <button onClick={() => setMessages([])} className="text-white/30 hover:text-white/60 ml-auto">
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-center">
                  <Cpu className="w-10 h-10 text-[#a8ff3e]/30 mb-3" />
                  <p className="text-white/40 text-sm">Send a message to start</p>
                  <p className="text-white/20 text-xs mt-1">Powered by the Sprinkle AI Gateway</p>
                </div>
              )}
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] px-3 py-2 rounded-xl text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#a8ff3e]/15 text-[#a8ff3e] rounded-br-sm'
                      : 'bg-white/5 text-white/90 rounded-bl-sm'
                  }`}>
                    {m.content}
                  </div>
                </div>
              ))}
              {chatMutation.isPending && (
                <div className="flex justify-start">
                  <div className="bg-white/5 px-3 py-2 rounded-xl rounded-bl-sm">
                    <div className="flex gap-1">
                      {[0, 1, 2].map(i => (
                        <div key={i} className="w-1.5 h-1.5 bg-[#a8ff3e]/60 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.1}s` }} />
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-white/5 flex gap-2">
              <Textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); } }}
                placeholder="Type a message..."
                className="bg-white/5 border-white/10 text-white resize-none text-sm min-h-[40px] max-h-32"
                rows={1}
              />
              <Button
                onClick={sendChat}
                disabled={!input.trim() || chatMutation.isPending}
                className="bg-[#a8ff3e] text-black hover:bg-[#a8ff3e]/90 shrink-0 h-10 w-10 p-0"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </TabsContent>

        {/* Image tab */}
        <TabsContent value="image" className="mt-4">
          <div className="bg-[#111] border border-white/5 rounded-xl p-4 space-y-4">
            <div className="flex gap-2">
              <Textarea
                value={imagePrompt}
                onChange={e => setImagePrompt(e.target.value)}
                placeholder="Describe the image you want to generate..."
                className="bg-white/5 border-white/10 text-white resize-none text-sm"
                rows={3}
              />
            </div>
            <Button
              onClick={() => imageMutation.mutate({ prompt: imagePrompt, model: 'dall-e-3' })}
              disabled={!imagePrompt.trim() || imageMutation.isPending}
              className="bg-[#a8ff3e] text-black hover:bg-[#a8ff3e]/90 font-semibold"
            >
              <ImageIcon className="w-4 h-4 mr-2" />
              {imageMutation.isPending ? 'Generating...' : 'Generate Image'}
            </Button>
            {generatedImage && (
              <div className="rounded-xl overflow-hidden border border-white/10">
                <img src={generatedImage} alt="Generated" className="w-full" />
              </div>
            )}
            {!generatedImage && !imageMutation.isPending && (
              <div className="h-48 border border-dashed border-white/10 rounded-xl flex items-center justify-center">
                <p className="text-white/20 text-sm">Generated image will appear here</p>
              </div>
            )}
            {imageMutation.isPending && (
              <div className="h-48 border border-white/10 rounded-xl flex items-center justify-center bg-white/5">
                <div className="text-center">
                  <div className="w-8 h-8 border-2 border-[#a8ff3e] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  <p className="text-white/40 text-xs">Generating with DALL-E 3...</p>
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        {/* History tab */}
        <TabsContent value="history" className="mt-4">
          <div className="bg-[#111] border border-white/5 rounded-xl overflow-hidden">
            {requests.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-white/40 text-sm">No AI requests yet</p>
              </div>
            ) : (
              <div className="divide-y divide-white/5">
                {requests.map(r => (
                  <div key={r.id} className="flex items-center gap-3 px-4 py-3">
                    <div className={`w-2 h-2 rounded-full shrink-0 ${r.status === 'success' ? 'bg-[#a8ff3e]' : 'bg-red-500'}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-white/80">{r.model}</p>
                      <p className="text-[10px] text-white/30">{r.type}</p>
                    </div>
                    <div className="text-right shrink-0">
                      {r.durationMs && <p className="text-xs text-white/40">{r.durationMs}ms</p>}
                      <p className="text-[10px] text-white/25">{formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
