import React from "react";
import { cn } from "@/utils/cn";
import { Shield, Brain, Layers, Zap, FolderOpen, CheckCircle } from "lucide-react";
import { motion } from "framer-motion";
import { Card, CardContent } from "../ui/card";

const reasons = [
  {
    icon: Shield,
    title: "Evidence-Based Research Assistance",
    description: "Every AI response is grounded in your uploaded documents with explicit source citations. No hallucinations, no made-up references — only verifiable evidence from your papers.",
    proof: "RAG pipeline with source attribution",
  },
  {
    icon: Brain,
    title: "Context-Aware Document Retrieval",
    description: "Semantic search understands the meaning behind your queries, not just keywords. Find relevant passages even when terminology differs across papers.",
    proof: "Vector embeddings + FAISS retrieval",
  },
  {
    icon: Layers,
    title: "Multiple-Paper Intelligence",
    description: "Analyze relationships across papers simultaneously. Compare methodologies, identify contradictions, synthesize findings, and discover research gaps across your entire library.",
    proof: "Multi-document RAG & analysis",
  },
  {
    icon: Zap,
    title: "Faster Literature Review",
    description: "Reduce weeks of reading to hours of targeted inquiry. Ask specific questions, get synthesized answers, and generate structured reports automatically.",
    proof: "80% time reduction reported",
  },
  {
    icon: FolderOpen,
    title: "Centralized Research Workspace",
    description: "All your papers, notes, conversations, and reports in one place. Organize by project, search across everything, and pick up where you left off.",
    proof: "Unified document & chat management",
  },
];

export function WhyResearchMind() {
  return (
    <section id="why" className="py-20 lg:py-28" aria-labelledby="why-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <motion.h2
            id="why-heading"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-3xl sm:text-4xl font-bold tracking-tight"
          >
            Why ResearchMind?
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="mt-4 text-lg text-muted-foreground"
          >
            Built for researchers who need reliable, evidence-based AI assistance. Not a chatbot — a research partner.
          </motion.p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reasons.map((reason, index) => (
            <motion.article
              key={reason.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1, duration: 0.5 }}
            >
              <Card className="h-full border-border/50 hover:border-primary/30 transition-colors">
                <CardContent className="p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                    <reason.icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-semibold mb-3">{reason.title}</h3>
                  <p className="text-muted-foreground mb-4">{reason.description}</p>
                  <div className="flex items-center gap-2 text-sm text-primary font-medium">
                    <CheckCircle className="h-4 w-4" />
                    <span>{reason.proof}</span>
                  </div>
                </CardContent>
              </Card>
            </motion.article>
          ))}
        </div>

        <div className="mt-16 rounded-2xl border border-border bg-card p-8 md:p-12">
          <div className="max-w-3xl mx-auto text-center">
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight mb-4">
              Built with Transparency
            </h3>
            <p className="text-muted-foreground mb-6">
              We believe AI research tools should be honest about their capabilities and limitations.
            </p>
            <div className="grid sm:grid-cols-3 gap-6 text-left">
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium">No fabricated citations</h4>
                  <p className="text-sm text-muted-foreground">Every source link points to actual document chunks</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium">No accuracy guarantees</h4>
                  <p className="text-sm text-muted-foreground">AI can make mistakes — always verify critical claims</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium">Your data stays yours</h4>
                  <p className="text-sm text-muted-foreground">Documents never leave your workspace without consent</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
