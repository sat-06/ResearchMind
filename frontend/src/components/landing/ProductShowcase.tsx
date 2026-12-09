import React, { useState } from "react";
import { cn } from "@/utils/cn";
import { Button } from "../ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../ui/tabs";
import { Brain, MessageSquare, FolderKanban, BarChart3 } from "lucide-react";
import { motion } from "framer-motion";

const tabs = [
  {
    id: "workspace",
    label: "Research Workspace",
    icon: Brain,
    content: (
      <div className="grid grid-cols-12 gap-4 h-[450px]">
        <div className="col-span-12 lg:col-span-4 space-y-4">
          <div className="rounded-lg border border-border bg-card p-4 space-y-3">
            <h4 className="font-medium text-sm flex items-center gap-2">
              <FolderKanban className="h-4 w-4" />
              Document Library
            </h4>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {[
                { name: "attention-is-all-you-need.pdf", status: "completed", pages: 15 },
                { name: "bert-pre-training.pdf", status: "completed", pages: 16 },
                { name: "gpt-3-language-models.pdf", status: "completed", pages: 75 },
                { name: "diffusion-models-beat-gans.pdf", status: "completed", pages: 28 },
                { name: "clip-learning-transferable.pdf", status: "processing", pages: 32 },
              ].map((doc) => (
                <div key={doc.name} className="flex items-center gap-2 p-2 rounded bg-muted/50 border border-border">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{doc.name}</p>
                    <p className="text-xs text-muted-foreground">{doc.pages} pages</p>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded bg-green-500/10 text-green-500">{doc.status}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-4 space-y-3">
            <h4 className="font-medium text-sm">Research Context</h4>
            <div className="space-y-2">
              {[
                { name: "attention-is-all-you-need.pdf", selected: true },
                { name: "bert-pre-training.pdf", selected: true },
                { name: "diffusion-models-beat-gans.pdf", selected: false },
              ].map((doc) => (
                <label key={doc.name} className="flex items-center gap-2 p-2 rounded bg-muted/50 border border-border cursor-pointer">
                  <input type="checkbox" defaultChecked={doc.selected} className="h-3 w-3 rounded border-border text-primary" />
                  <p className="text-xs truncate">{doc.name}</p>
                </label>
              ))}
            </div>
          </div>
        </div>
        <div className="col-span-12 lg:col-span-5 space-y-4">
          <div className="rounded-lg border border-border bg-card flex flex-col h-full">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-muted/50">
              <h4 className="font-medium text-sm">Research Conversation</h4>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="flex justify-end">
                <div className="bg-primary text-primary-foreground rounded-2xl p-3 max-w-[80%] rounded-br-sm">
                  <p className="text-sm">Compare the attention mechanisms in these papers</p>
                </div>
              </div>
              <div className="flex">
                <div className="bg-muted/50 border border-border rounded-2xl p-3 max-w-[85%] rounded-bl-sm">
                  <p className="text-sm">The Transformer uses multi-head self-attention... <span className="text-primary">[p.3]</span></p>
                  <p className="text-sm mt-1">BERT uses bidirectional self-attention... <span className="text-primary">[p.5]</span></p>
                  <p className="text-sm mt-1">GPT-3 uses masked self-attention (causal)... <span className="text-primary">[p.12]</span></p>
                  <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                    <span>3 sources cited</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="border-t border-border p-4">
              <div className="flex gap-2">
                <input placeholder="Ask a follow-up..." className="flex-1 h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none" readOnly />
                <Button size="icon"><span>→</span></Button>
              </div>
            </div>
          </div>
        </div>
        <div className="col-span-12 lg:col-span-3 space-y-4">
          <div className="rounded-lg border border-border bg-card p-4 space-y-3">
            <h4 className="font-medium text-sm flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Relevant Sources
            </h4>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {[
                { doc: "attention-is-all-you-need.pdf", page: 3, text: "Multi-head attention allows the model to jointly attend..." },
                { doc: "bert-pre-training.pdf", page: 5, text: "We use bidirectional self-attention for pre-training..." },
                { doc: "gpt-3-language-models.pdf", page: 12, text: "Causal masking prevents attention to future tokens..." },
              ].map((source, i) => (
                <div key={i} className="p-2 rounded bg-muted/50 border border-border">
                  <p className="text-xs font-medium text-primary">{source.doc}</p>
                  <p className="text-xs text-muted-foreground">Page {source.page}</p>
                  <p className="text-xs mt-1 line-clamp-2">{source.text}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-4 space-y-3">
            <h4 className="font-medium text-sm flex items-center gap-2">
              <Brain className="h-4 w-4 text-primary" />
              AI Insights
            </h4>
            <div className="space-y-2">
              {[
                "All three use self-attention but with different masking strategies",
                "Bidirectional vs causal attention is a key architectural difference",
                "Research gap: Efficient attention for long sequences",
              ].map((insight, i) => (
                <div key={i} className="p-2 rounded bg-primary/5 border border-primary/10 text-xs">
                  {insight}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: "chat",
    label: "AI Chat",
    icon: MessageSquare,
    content: (
      <div className="rounded-lg border border-border bg-card flex flex-col h-[450px]">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-muted/50">
          <h4 className="font-medium text-sm">Research Conversation</h4>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {[
            { role: "user", content: "What are the key differences in training objectives?" },
            { role: "assistant", content: "The three papers use fundamentally different training objectives:\n\n1. **Transformer (Vaswani et al.)**: Sequence-to-sequence with teacher forcing\n2. **BERT (Devlin et al.)**: Masked Language Modeling + Next Sentence Prediction\n3. **GPT-3 (Brown et al.)**: Autoregressive language modeling\n\n[Sources: p.3, p.5, p.12]", sources: 3 },
            { role: "user", content: "Which approach scales better?" },
            { role: "assistant", content: "GPT-3's autoregressive approach scales most effectively to 175B parameters... [Sources: p.12, p.24]" },
          ].map((msg, i) => (
            <div key={i} className={cn("flex gap-3", msg.role === "user" && "justify-end")}>
              <div className={cn("max-w-[80%] rounded-2xl p-3", msg.role === "user" ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-muted/50 border border-border rounded-bl-sm")}>
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                {msg.sources && <div className="mt-2 text-xs text-muted-foreground">{msg.sources} sources</div>}
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-border p-4">
          <div className="flex gap-2">
            <input placeholder="Type your question..." className="flex-1 h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none" readOnly />
            <Button size="icon"><span>→</span></Button>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: "library",
    label: "Paper Library",
    icon: FolderKanban,
    content: (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-medium">Document Library (4 documents)</h4>
          <Button variant="outline" size="sm">Upload New</Button>
        </div>
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="grid grid-cols-[1fr_80px_100px_100px_100px] gap-4 p-4 text-sm font-medium text-muted-foreground border-b border-border">
            <div>Document</div>
            <div>Type</div>
            <div>Pages</div>
            <div>Status</div>
            <div>Actions</div>
          </div>
          <div className="divide-y divide-border">
            {[
              { name: "attention-is-all-you-need.pdf", type: "PDF", pages: 15, status: "completed", date: "2 hours ago" },
              { name: "bert-pre-training.pdf", type: "PDF", pages: 16, status: "completed", date: "5 hours ago" },
              { name: "gpt-3-language-models.pdf", type: "PDF", pages: 75, status: "completed", date: "1 day ago" },
              { name: "diffusion-models-beat-gans.pdf", type: "PDF", pages: 28, status: "completed", date: "2 days ago" },
              { name: "handwritten-notes.jpg", type: "Image", pages: 1, status: "completed", date: "3 days ago" },
            ].map((doc) => (
              <div key={doc.name} className="grid grid-cols-[1fr_80px_100px_100px_100px] gap-4 p-4 items-center">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium truncate">{doc.name}</p>
                    <p className="text-xs text-muted-foreground">Uploaded {doc.date}</p>
                  </div>
                </div>
                <span className="text-xs text-muted-foreground">{doc.type}</span>
                <span className="text-xs text-muted-foreground">{doc.pages} pages</span>
                <span className="text-xs px-2 py-0.5 rounded bg-green-500/10 text-green-500">{doc.status}</span>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8"><span>→</span></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8"><span>⋮</span></Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
  },
  {
    id: "analysis",
    label: "Research Analysis",
    icon: BarChart3,
    content: (
      <div className="grid md:grid-cols-2 gap-4 h-[450px]">
        <div className="rounded-lg border border-border bg-card p-4 space-y-4">
          <h4 className="font-medium flex items-center gap-2">
            <Brain className="h-4 w-4 text-primary" />
            Research Themes
          </h4>
          <div className="space-y-2">
            {[
              "Attention Mechanisms & Transformers",
              "Pre-training Objectives for Language Models",
              "Scaling Laws for Neural Networks",
              "Generative Modeling with Diffusion",
              "Cross-modal Representation Learning",
            ].map((theme, i) => (
              <div key={i} className="p-3 rounded-lg bg-muted/50 border border-border flex items-center justify-between">
                <span className="text-sm">{theme}</span>
                <span className="text-xs px-2 py-0.5 rounded bg-primary/10 text-primary">3 papers</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 space-y-4">
          <h4 className="font-medium flex items-center gap-2">
            <Brain className="h-4 w-4 text-primary" />
            Methodologies
          </h4>
          <div className="space-y-2">
            {[
              { name: "Self-Attention", count: 3 },
              { name: "Masked Language Modeling", count: 1 },
              { name: "Autoregressive Modeling", count: 1 },
              { name: "Denoising Diffusion", count: 1 },
              { name: "Contrastive Learning", count: 1 },
            ].map((m) => (
              <div key={m.name} className="p-3 rounded-lg bg-muted/50 border border-border">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">{m.name}</span>
                  <span className="text-xs text-muted-foreground">{m.count} paper(s)</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${(m.count / 3) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 space-y-4 md:col-span-2">
          <h4 className="font-medium flex items-center gap-2">
            <Brain className="h-4 w-4 text-primary" />
            Research Gaps Identified
          </h4>
          <div className="grid md:grid-cols-3 gap-4">
            {[
              { title: "Efficient Attention", desc: "No paper addresses quadratic attention complexity for long sequences" },
              { title: "Multilingual Scaling", desc: "Limited analysis of scaling laws beyond English" },
              { title: "Compute Efficiency", desc: "All approaches require massive computational resources" },
            ].map((gap, i) => (
              <div key={i} className="p-4 rounded-lg border-l-4 border-primary bg-primary/5">
                <h5 className="font-medium mb-1">{gap.title}</h5>
                <p className="text-sm text-muted-foreground">{gap.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
  },
];

function FileText({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>;
}

export function ProductShowcase() {
  const [activeTab, setActiveTab] = useState(tabs[0].id);

  return (
    <section id="showcase" className="py-20 lg:py-28" aria-labelledby="showcase-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <motion.h2
            id="showcase-heading"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-3xl sm:text-4xl font-bold tracking-tight"
          >
            Product Showcase
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="mt-4 text-lg text-muted-foreground"
          >
            Explore the key interfaces of ResearchMind AI. These are illustrative previews using sample data.
          </motion.p>
        </div>

        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4 bg-muted/50 p-1">
              {tabs.map((tab) => (
                <TabsTrigger key={tab.id} value={tab.id} className="gap-2 px-4 py-2.5">
                  <tab.icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </TabsTrigger>
              ))}
            </TabsList>
            {tabs.map((tab) => (
              <TabsContent key={tab.id} value={tab.id} className="p-6">
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  {tab.content}
                </motion.div>
              </TabsContent>
            ))}
          </Tabs>
        </div>

        <p className="text-center text-sm text-muted-foreground mt-6">
          <em>Note: These are illustrative interface previews using sample data. Actual data will appear after you upload documents and use the product.</em>
        </p>
      </div>
    </section>
  );
}
