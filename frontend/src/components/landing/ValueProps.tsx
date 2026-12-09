import React from "react";
import { cn } from "@/utils/cn";
import { Brain, Link2, Zap, FileText, CheckCircle } from "lucide-react";
import { motion } from "framer-motion";

const valueProps = [
  {
    icon: Zap,
    title: "Understand Research Faster",
    description: "Get answers to complex research questions in seconds, not hours. Our AI reads and synthesizes your papers instantly.",
    benefit: "Reduce literature review time by up to 80%",
  },
  {
    icon: Link2,
    title: "Discover Connections Across Papers",
    description: "Identify relationships, contradictions, and convergence across multiple research papers automatically.",
    benefit: "Uncover insights hidden in isolated reading",
  },
  {
    icon: Brain,
    title: "Ask Questions Grounded in Your Documents",
    description: "Every answer comes with source citations. No hallucinations — only evidence-based responses from your uploaded papers.",
    benefit: "Trustworthy, verifiable research assistance",
  },
  {
    icon: FileText,
    title: "Generate Structured Research Reports",
    description: "Create comprehensive reports with summaries, comparisons, and analysis. Export as PDF or DOCX for sharing.",
    benefit: "Publication-ready outputs in minutes",
  },
];

export function ValueProps() {
  return (
    <section id="value-props" className="py-20 lg:py-28" aria-labelledby="value-props-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <motion.h2
            id="value-props-heading"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-3xl sm:text-4xl font-bold tracking-tight"
          >
            Core Value Propositions
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="mt-4 text-lg text-muted-foreground"
          >
            ResearchMind AI transforms how you interact with academic literature. Here's what makes it different.
          </motion.p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {valueProps.map((prop, index) => (
            <motion.article
              key={prop.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1, duration: 0.5 }}
              className="group relative rounded-2xl border border-border bg-card p-6 transition-all duration-300 hover:shadow-xl hover:border-primary/30 hover:-translate-y-1"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                <prop.icon className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-semibold mb-2">{prop.title}</h3>
              <p className="text-sm text-muted-foreground mb-4">{prop.description}</p>
              <div className="flex items-center gap-2 text-sm text-primary font-medium">
                <CheckCircle className="h-4 w-4" />
                <span>{prop.benefit}</span>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
