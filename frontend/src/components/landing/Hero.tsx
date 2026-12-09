import React from "react";
import { cn } from "@/utils/cn";
import { Button } from "../ui/button";
import { ArrowRight, Sparkles, Zap, Brain, Search, FileText, Link2 } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "../ui/badge";

interface HeroProps {
  onScrollToFeatures?: () => void;
}

export function Hero({ onScrollToFeatures }: HeroProps) {
  const features = [
    { icon: Brain, label: "AI Research Assistant", desc: "Ask questions grounded in your documents" },
    { icon: Search, label: "Semantic Search", desc: "Find relevant passages across papers instantly" },
    { icon: FileText, label: "Smart Summarization", desc: "Generate structured summaries automatically" },
    { icon: Link2, label: "Source Citations", desc: "Every answer backed by document references" },
  ];

  return (
    <section className="relative overflow-hidden py-20 lg:py-32" aria-labelledby="hero-heading">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-accent/5" aria-hidden="true" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent" aria-hidden="true" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div className="space-y-8 text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>New: Multi-paper comparison & research gap analysis</span>
            </motion.div>

            <motion.h1
              id="hero-heading"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-balance"
            >
              Turn Research Papers Into{" "}
              <span className="gradient-text">Research Insights</span>
              .
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto lg:mx-0 text-balance"
            >
              Your intelligent research workspace. Upload academic papers, explore evidence, uncover research gaps,
              compare methodologies and generate meaningful insights with AI.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 lg:justify-start"
            >
              <Button size="lg" className="gap-2" asChild>
                <a href="/register">
                  Start Researching
                  <ArrowRight className="h-4 w-4" />
                </a>
              </Button>
              <Button size="lg" variant="outline" onClick={onScrollToFeatures}>
                Explore Features
              </Button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="flex flex-wrap items-center justify-center gap-6 lg:justify-start text-sm text-muted-foreground"
            >
              {features.map((feature, index) => (
                <motion.div
                  key={feature.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.5 + index * 0.1 }}
                  className="flex items-center gap-2"
                >
                  <feature.icon className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span className="font-medium">{feature.label}</span>
                </motion.div>
              ))}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="relative"
          >
            <ProductPreview />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function ProductPreview() {
  return (
    <div className="relative rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-muted/50">
        <div className="flex gap-1.5">
          <div className="h-3 w-3 rounded-full bg-red-500" />
          <div className="h-3 w-3 rounded-full bg-yellow-500" />
          <div className="h-3 w-3 rounded-full bg-green-500" />
        </div>
        <div className="flex-1 text-center text-sm text-muted-foreground font-mono">
          research-workspace
        </div>
      </div>

      <div className="p-6 h-[500px] overflow-hidden">
        <div className="grid grid-cols-12 gap-4 h-full">
          <div className="col-span-12 lg:col-span-4 space-y-4">
            <DocumentListPreview />
            <DocumentSelectorPreview />
          </div>
          <div className="col-span-12 lg:col-span-5 space-y-4">
            <ChatPreview />
          </div>
          <div className="col-span-12 lg:col-span-3 space-y-4">
            <SourcesPreview />
            <InsightsPreview />
          </div>
        </div>
      </div>
    </div>
  );
}

function DocumentListPreview() {
  const docs = [
    { name: "attention-is-all-you-need.pdf", status: "completed", pages: 15 },
    { name: "bert-pre-training.pdf", status: "completed", pages: 16 },
    { name: "gpt-3-language-models.pdf", status: "processing", pages: 75 },
    { name: "diffusion-models.pdf", status: "completed", pages: 28 },
  ];

  return (
    <div className="rounded-lg border border-border bg-background p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-medium text-sm">Uploaded Papers</h4>
        <span className="text-xs text-muted-foreground">4 documents</span>
      </div>
      <div className="space-y-2 max-h-48 overflow-y-auto">
        {docs.map((doc) => (
          <div
            key={doc.name}
            className="flex items-center gap-3 p-2 rounded-lg bg-card border border-border hover:border-primary/30 transition-colors"
          >
            <FileText className="h-5 w-5 text-muted-foreground" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{doc.name}</p>
              <p className="text-xs text-muted-foreground">{doc.pages} pages</p>
            </div>
            <Badge variant={doc.status === "completed" ? "success" : "warning"}>
              {doc.status}
            </Badge>
          </div>
        ))}
      </div>
    </div>
  );
}

function DocumentSelectorPreview() {
  return (
    <div className="rounded-lg border border-border bg-background p-4 space-y-3">
      <h4 className="font-medium text-sm">Research Context</h4>
      <div className="space-y-2">
        {[
          { name: "attention-is-all-you-need.pdf", selected: true },
          { name: "bert-pre-training.pdf", selected: true },
          { name: "diffusion-models.pdf", selected: false },
        ].map((doc) => (
          <label
            key={doc.name}
            className="flex items-center gap-2 p-2 rounded-lg bg-card border border-border cursor-pointer hover:border-primary/30 transition-colors"
          >
            <input
              type="checkbox"
              defaultChecked={doc.selected}
              className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
            />
            <p className="text-sm truncate">{doc.name}</p>
          </label>
        ))}
      </div>
    </div>
  );
}

function ChatPreview() {
  const messages = [
    { role: "user", content: "What are the key architectural differences between Transformers and BERT?" },
    { role: "assistant", content: "Based on the selected papers, here are the key architectural differences:\n\n1. **Attention Mechanism**: Transformers use self-attention... [Source: attention-is-all-you-need.pdf, p.3]\n2. **Bidirectionality**: BERT uses bidirectional encoding... [Source: bert-pre-training.pdf, p.5]\n3. **Pre-training Objectives**: Different approaches...", sources: 3 },
  ];

  return (
    <div className="rounded-lg border border-border bg-background flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={msg.role === "user" ? "flex justify-end" : "flex"}>
            <div
              className={
                msg.role === "user"
                  ? "max-w-[80%] rounded-2xl p-4 bg-primary text-primary-foreground rounded-br-md"
                  : "max-w-[80%] rounded-2xl p-4 bg-card border border-border rounded-bl-md"
              }
            >
              <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
              {msg.sources && (
                <div className="mt-2 flex items-center gap-1 text-xs opacity-70">
                  <Link2 className="h-3 w-3" />
                  <span>{msg.sources} sources cited</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-border p-4">
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Ask a research question..."
            className="flex-1 h-10 rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            readOnly
          />
          <Button size="icon" className="h-10">
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function SourcesPreview() {
  return (
    <div className="rounded-lg border border-border bg-background p-4 space-y-3">
      <h4 className="font-medium text-sm">Relevant Sources</h4>
      <div className="space-y-2 max-h-64 overflow-y-auto">
        {[
          { doc: "attention-is-all-you-need.pdf", page: 3, text: "The Transformer architecture relies entirely on self-attention mechanisms..." },
          { doc: "bert-pre-training.pdf", page: 5, text: "BERT uses bidirectional Transformers pre-trained on masked language modeling..." },
          { doc: "attention-is-all-you-need.pdf", page: 4, text: "Multi-head attention allows the model to jointly attend to information..." },
        ].map((source, i) => (
          <div key={i} className="p-3 rounded-lg bg-card border border-border">
            <p className="text-xs font-medium text-primary">{source.doc}</p>
            <p className="text-xs text-muted-foreground">Page {source.page}</p>
            <p className="text-sm mt-1 line-clamp-2">{source.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function InsightsPreview() {
  return (
    <div className="rounded-lg border border-border bg-background p-4 space-y-3">
      <h4 className="font-medium text-sm flex items-center gap-2">
        <Zap className="h-4 w-4 text-primary" />
        AI Insights
      </h4>
      <div className="space-y-2">
        {[
          "Research gap identified in positional encoding approaches",
          "Methodology comparison: 3 distinct training paradigms found",
          "Cross-paper citation network suggests convergence trends",
        ].map((insight, i) => (
          <div key={i} className="p-3 rounded-lg bg-primary/5 border border-primary/10">
            <p className="text-sm">{insight}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
