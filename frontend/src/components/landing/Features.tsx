import React from "react";
import { cn } from "@/utils/cn";
import {
  FileText,
  MessageSquare,
  Search,
  GitCompare,
  Lightbulb,
  FileOutput,
  ScanEye,
  ClipboardList,
  CheckCircle,
} from "lucide-react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";

const features = [
  {
    icon: FileText,
    title: "Smart PDF Ingestion",
    description: "Upload research papers with intelligent text extraction, metadata parsing, and automatic chunking for optimal retrieval.",
    benefits: [
      "Automatic text extraction with PyMuPDF",
      "Metadata parsing (title, author, date)",
      "Smart chunking with configurable overlap",
      "Vector embeddings for semantic search",
      "Processing status tracking",
    ],
    preview: (
      <div className="space-y-3">
        <div className="flex items-center gap-3 p-3 rounded-lg bg-card border border-border">
          <FileText className="h-5 w-5 text-primary" />
          <div className="flex-1">
            <p className="font-medium text-sm">attention-is-all-you-need.pdf</p>
            <p className="text-xs text-muted-foreground">15 pages • Completed</p>
          </div>
          <Badge variant="success">Ready</Badge>
        </div>
        <div className="flex items-center gap-3 p-3 rounded-lg bg-card border border-border">
          <FileText className="h-5 w-5 text-primary" />
          <div className="flex-1">
            <p className="font-medium text-sm">bert-pre-training.pdf</p>
            <p className="text-xs text-muted-foreground">16 pages • Processing...</p>
          </div>
          <Badge variant="warning">Processing</Badge>
        </div>
        <div className="h-20 bg-muted/50 rounded-lg flex items-center justify-center text-muted-foreground text-sm">
          Drag & drop zone preview
        </div>
      </div>
    ),
  },
  {
    icon: MessageSquare,
    title: "AI Research Chat",
    description: "Converse with your documents using natural language. Get evidence-based answers with inline source citations.",
    benefits: [
      "RAG-powered question answering",
      "Conversation history & context",
      "Source citations with page numbers",
      "Multiple document context selection",
      "Markdown & LaTeX rendering",
    ],
    preview: (
      <div className="space-y-3 h-64 overflow-y-auto">
        <div className="flex justify-end">
          <div className="bg-primary text-primary-foreground rounded-2xl p-3 max-w-[80%] rounded-br-sm">
            <p className="text-sm">What methodology do these papers share?</p>
          </div>
        </div>
        <div className="flex">
          <div className="bg-card border border-border rounded-2xl p-3 max-w-[80%] rounded-bl-sm">
            <p className="text-sm">Both papers use Transformer architectures with self-attention mechanisms... <span className="text-primary">[Source: p.3, p.5]</span></p>
            <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
              <CheckCircle className="h-3 w-3" /> 3 sources cited
            </div>
          </div>
        </div>
        <div className="flex justify-end">
          <div className="bg-primary text-primary-foreground rounded-2xl p-3 max-w-[80%] rounded-br-sm">
            <p className="text-sm">Compare their training objectives</p>
          </div>
        </div>
      </div>
    ),
  },
  {
    icon: Search,
    title: "Semantic Search",
    description: "Find relevant passages across all your documents instantly using vector similarity search powered by FAISS.",
    benefits: [
      "Sub-second search across thousands of chunks",
      "Hybrid search (semantic + keyword)",
      "Filter by document, page, or date",
      "Relevance scoring & ranking",
      "Context-aware result snippets",
    ],
    preview: (
      <div className="space-y-3">
        <div className="rounded-lg border border-border p-3 bg-card">
          <input
            type="search"
            placeholder="Search across all documents..."
            className="w-full bg-transparent outline-none text-sm placeholder:text-muted-foreground"
            readOnly
          />
        </div>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {[
            { doc: "attention-is-all-you-need.pdf", page: 3, score: 0.94, text: "The Transformer architecture relies entirely on self-attention..." },
            { doc: "bert-pre-training.pdf", page: 5, score: 0.89, text: "BERT uses bidirectional Transformers pre-trained on masked LM..." },
            { doc: "gpt-3-language-models.pdf", page: 12, score: 0.82, text: "Scaling laws for neural language models show..." },
          ].map((result, i) => (
            <div key={i} className="p-3 rounded-lg bg-card border border-border">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-primary">{result.doc}</span>
                <Badge variant="muted">{Math.round(result.score * 100)}%</Badge>
              </div>
              <p className="text-xs text-muted-foreground">Page {result.page}</p>
              <p className="text-sm mt-1 line-clamp-2">{result.text}</p>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    icon: GitCompare,
    title: "Multi-Paper Comparison",
    description: "Compare multiple papers side-by-side across research objectives, methodologies, datasets, findings, and limitations.",
    benefits: [
      "Structured comparison tables",
      "Research objective alignment",
      "Methodology comparison matrix",
      "Dataset & evaluation comparison",
      "Limitations & gaps identification",
    ],
    preview: (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th className="pb-2">Aspect</th>
              <th className="pb-2 px-2">Paper A</th>
              <th className="pb-2 px-2">Paper B</th>
              <th className="pb-2 px-2">Paper C</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {[
              { aspect: "Architecture", a: "Transformer", b: "BERT", c: "GPT-3" },
              { aspect: "Training", a: "Seq2Seq", b: "MLM + NSP", c: "Autoregressive" },
              { aspect: "Parameters", a: "65M", b: "110M", c: "175B" },
            ].map((row, i) => (
              <tr key={i} className={i % 2 === 0 ? "bg-muted/30" : ""}>
                <td className="py-2 font-medium text-sm">{row.aspect}</td>
                <td className="py-2 px-2 text-xs">{row.a}</td>
                <td className="py-2 px-2 text-xs">{row.b}</td>
                <td className="py-2 px-2 text-xs">{row.c}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ),
  },
  {
    icon: Lightbulb,
    title: "Research Gap Analysis",
    description: "Automatically identify research gaps, limitations, and future directions across your document collection.",
    benefits: [
      "Cross-paper gap identification",
      "Limitation synthesis",
      "Future direction suggestions",
      "Theme clustering",
      "Methodology convergence analysis",
    ],
    preview: (
      <div className="space-y-3">
        {[
          { type: "Gap", title: "Positional Encoding", desc: "No paper explores relative positional encodings for long sequences" },
          { type: "Limitation", title: "Compute Efficiency", desc: "All three papers require massive compute for training" },
          { type: "Direction", title: "Sparse Attention", desc: "Emerging trend toward sparse attention mechanisms" },
        ].map((item, i) => (
          <div key={i} className="p-4 rounded-lg border-l-4 border-primary bg-primary/5">
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="primary">{item.type}</Badge>
              <h4 className="font-medium">{item.title}</h4>
            </div>
            <p className="text-sm text-muted-foreground">{item.desc}</p>
          </div>
        ))}
      </div>
    ),
  },
  {
    icon: FileOutput,
    title: "Intelligent Summarization",
    description: "Generate structured summaries covering objectives, methodology, results, and conclusions for any paper.",
    benefits: [
      "Section-wise summaries",
      "Key findings extraction",
      "Methodology overview",
      "Contribution highlighting",
      "Exportable summary format",
    ],
    preview: (
      <div className="space-y-3 max-h-64 overflow-y-auto">
        {[
          "Objective: Propose a novel architecture based solely on attention mechanisms...",
          "Methodology: The Transformer uses an encoder-decoder structure with multi-head self-attention...",
          "Results: Achieved state-of-the-art on WMT 2014 English-to-German and English-to-French translation...",
          "Conclusion: The Transformer generalizes well to other tasks by varying attention patterns...",
        ].map((section, i) => (
          <div key={i} className="p-3 rounded-lg bg-card border border-border">
            <p className="text-sm">{section}</p>
          </div>
        ))}
      </div>
    ),
  },
  {
    icon: ScanEye,
    title: "Scanned Notes OCR",
    description: "Upload handwritten or printed research notes. OCR extraction with manual correction and search integration.",
    benefits: [
      "Tesseract OCR integration",
      "Image preprocessing for better accuracy",
      "Manual text correction interface",
      "Vector indexing for search",
      "Camera capture support",
    ],
    preview: (
      <div className="space-y-3">
        <div className="aspect-video bg-muted/50 rounded-lg flex items-center justify-center text-muted-foreground">
          Scanned note preview
        </div>
        <div className="p-3 rounded-lg bg-card border border-border">
          <p className="text-sm font-medium mb-2">Extracted Text</p>
          <textarea
            className="w-full h-24 bg-transparent outline-none text-sm resize-none"
            readOnly
            defaultValue="Attention is all you need\n\nThe Transformer model architecture..."
          />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">Edit Text</Button>
          <Button size="sm">Save Note</Button>
        </div>
      </div>
    ),
  },
  {
    icon: ClipboardList,
    title: "Research Report Generation",
    description: "Create comprehensive research reports with summaries, comparisons, and analysis. Export as PDF or DOCX.",
    benefits: [
      "Customizable report sections",
      "Include summaries, comparisons, analysis",
      "Professional PDF/DOCX output",
      "Automatic table of contents",
      "Citation bibliography included",
    ],
    preview: (
      <div className="space-y-3">
        <div className="p-4 rounded-lg bg-card border border-border">
          <h4 className="font-medium mb-3">Report Configuration</h4>
          <div className="space-y-2">
            {[
              "Include paper summaries",
              "Include comparison analysis",
              "Include research gap analysis",
              "Add table of contents",
              "Include bibliography",
            ].map((opt, i) => (
              <label key={i} className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="h-4 w-4 rounded border-border text-primary" />
                <span className="text-sm">{opt}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">Generate PDF</Button>
          <Button>Generate DOCX</Button>
        </div>
      </div>
    ),
  },
];

export function Features() {
  return (
    <section id="features" className="py-20 lg:py-28" aria-labelledby="features-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <motion.h2
            id="features-heading"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-3xl sm:text-4xl font-bold tracking-tight"
          >
            Features
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="mt-4 text-lg text-muted-foreground"
          >
            Every feature is designed to accelerate your research workflow from ingestion to insight.
          </motion.p>
        </div>

        <div className="space-y-8">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1, duration: 0.5 }}
              className="grid lg:grid-cols-3 gap-6 items-start"
            >
              <div className="lg:col-span-1">
                <div className="sticky top-24">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-6">
                    <feature.icon className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <h3 className="text-2xl font-bold tracking-tight mb-4">{feature.title}</h3>
                  <p className="text-muted-foreground mb-6">{feature.description}</p>
                  <ul className="space-y-2" role="list">
                    {feature.benefits.map((benefit, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="lg:col-span-2">
                <Card className="overflow-hidden">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg">Interface Preview</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">{feature.preview}</CardContent>
                </Card>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
