import React from "react";
import { cn } from "@/utils/cn";
import { Upload, Cpu, Search, FileOutput, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

const steps = [
  {
    number: "01",
    icon: Upload,
    title: "Upload Research",
    description: "Upload PDF research papers and scanned notes. Drag and drop multiple files at once with progress tracking.",
    details: ["Support for PDFs up to 50MB", "Automatic text extraction", "OCR for scanned documents", "Batch processing up to 10 files"],
  },
  {
    number: "02",
    icon: Cpu,
    title: "AI Processing",
    description: "Our pipeline extracts text, preprocesses content, generates embeddings, and indexes documents for semantic search.",
    details: ["Text cleaning & normalization", "Smart chunking with overlap", "Vector embeddings (384-dim)", "FAISS indexing for fast retrieval"],
  },
  {
    number: "03",
    icon: Search,
    title: "Research Intelligence",
    description: "Ask questions, discover relevant passages, compare papers, and identify research gaps with AI-powered analysis.",
    details: ["RAG-based question answering", "Multi-paper comparison", "Research gap analysis", "Theme & methodology extraction"],
  },
  {
    number: "04",
    icon: FileOutput,
    title: "Generate Insights",
    description: "Create summaries, comparative analysis, and downloadable research reports with proper citations.",
    details: ["Structured paper summaries", "Comparative analysis tables", "PDF & DOCX export", "Citation-ready formatting"],
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 lg:py-28" aria-labelledby="how-it-works-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <motion.h2
            id="how-it-works-heading"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-3xl sm:text-4xl font-bold tracking-tight"
          >
            How ResearchMind Works
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="mt-4 text-lg text-muted-foreground"
          >
            A streamlined four-step workflow from upload to insight. Each step builds on the previous one.
          </motion.p>
        </div>

        <div className="relative">
          <div className="hidden lg:block absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-0.5 bg-gradient-to-r from-transparent via-primary/30 to-transparent" aria-hidden="true" />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 relative z-10">
            {steps.map((step, index) => (
              <motion.article
                key={step.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.15, duration: 0.5 }}
                className="relative"
              >
                <div className="flex flex-col items-center text-center lg:items-start">
                  <div className="relative mb-6">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <step.icon className="h-8 w-8" aria-hidden="true" />
                    </div>
                    <span className="absolute -bottom-3 -right-3 text-3xl font-bold text-primary/20">{step.number}</span>
                  </div>

                  <h3 className="text-xl font-semibold mb-3">{step.title}</h3>
                  <p className="text-muted-foreground mb-6">{step.description}</p>

                  <ul className="space-y-2 text-sm" role="list">
                    {step.details.map((detail, i) => (
                      <motion.li
                        key={detail}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 + i * 0.05 }}
                        className="flex items-start gap-2 text-muted-foreground"
                      >
                        <span className="flex-shrink-0 h-1.5 w-1.5 rounded-full bg-primary/50 mt-2" />
                        <span>{detail}</span>
                      </motion.li>
                    ))}
                  </ul>
                </div>

                {index < steps.length - 1 && (
                  <motion.div
                    className="hidden lg:block absolute top-8 right-[-50%] w-full h-1 bg-gradient-to-r from-primary/30 to-transparent"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: 0.5 + index * 0.15, duration: 0.5 }}
                    style={{ transformOrigin: "left" }}
                  />
                )}
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
