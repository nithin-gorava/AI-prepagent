import { useState, useRef } from "react";
import { 
  FileText, 
  Upload, 
  Download, 
  Copy, 
  RotateCcw, 
  ChevronDown, 
  ChevronUp, 
  Lightbulb, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  BookOpen,
  GraduationCap
} from "lucide-react";
import { jsPDF } from "jspdf";
import * as pdfjs from "pdfjs-dist";

// PDF.js worker setup
pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const EXPERIENCE_OPTIONS = ["Fresher", "Junior", "Mid-level", "Senior", "Lead"];
const DIFFICULTY_OPTIONS = ["Easy", "Medium", "Hard"];

function QuestionCard({ q, index }) {
  const [showAnswer, setShowAnswer] = useState(false);
  const [showTip, setShowTip] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(q.question);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-blue-300 transition-all duration-300 group">
      <div className="p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex gap-4 items-start">
            <span className="shrink-0 w-8 h-8 rounded-lg bg-blue-50 text-blue-600 text-sm font-bold flex items-center justify-center border border-blue-100">
              {index + 1}
            </span>
            <div className="pt-1">
              <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border mb-2 inline-block
                ${q.difficulty === 'Easy' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 
                  q.difficulty === 'Hard' ? 'bg-rose-50 text-rose-700 border-rose-100' : 
                  'bg-amber-50 text-amber-700 border-amber-100'}`}>
                {q.difficulty}
              </span>
              <p className="text-slate-800 text-lg leading-relaxed font-semibold">{q.question}</p>
            </div>
          </div>
          <button 
            onClick={copyToClipboard}
            className="p-2 rounded-lg bg-slate-50 text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-all opacity-0 group-hover:opacity-100"
            title="Copy question"
          >
            {copied ? <CheckCircle2 size={16} /> : <Copy size={16} />}
          </button>
        </div>

        <div className="flex flex-wrap gap-3 mt-6">
          <button 
            onClick={() => setShowAnswer(!showAnswer)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border
              ${showAnswer ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-200' : 'bg-white border-slate-200 text-slate-600 hover:border-blue-300'}`}
          >
            {showAnswer ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {showAnswer ? "Hide Answer" : "Show Answer"}
          </button>
          <button 
            onClick={() => setShowTip(!showTip)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border
              ${showTip ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-200' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300'}`}
          >
            <Lightbulb size={14} className={showTip ? "text-amber-200" : "text-amber-500"} />
            {showTip ? "Hide Tip" : "Show Interview Tip"}
          </button>
        </div>

        {showAnswer && (
          <div className="mt-4 p-5 bg-blue-50/50 border border-blue-100 rounded-xl animate-in slide-in-from-top-2 duration-300">
            <h4 className="text-[10px] font-bold text-blue-700 uppercase tracking-widest mb-2">Model Answer</h4>
            <p className="text-sm text-slate-700 leading-relaxed font-medium">{q.answer}</p>
          </div>
        )}

        {showTip && (
          <div className="mt-3 p-5 bg-indigo-50/50 border border-indigo-100 rounded-xl animate-in slide-in-from-top-2 duration-300">
            <h4 className="text-[10px] font-bold text-indigo-700 uppercase tracking-widest mb-2">Pro Prep Tip</h4>
            <p className="text-sm text-slate-700 leading-relaxed italic">"{q.tip}"</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [role, setRole] = useState("");
  const [experience, setExperience] = useState("");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("Medium");
  const [resumeText, setResumeText] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (file.type === "application/pdf") {
      setIsParsing(true);
      setError("");
      try {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
        let fullText = "";
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          fullText += content.items.map(item => item.str).join(" ") + " ";
        }
        setResumeText(fullText.trim());
      } catch (err) {
        setError("Failed to parse PDF. Please try again or paste text manually.");
      } finally {
        setIsParsing(false);
      }
    } else {
      const reader = new FileReader();
      reader.onload = (e) => setResumeText(e.target.result);
      reader.readAsText(file);
    }
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError("");
    setQuestions([]);

    try {
      const res = await fetch(`${API_URL}/generate-questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          role: role.trim(), 
          experience, 
          topic: topic.trim(), 
          difficulty,
          resume_text: resumeText.trim() || null 
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Generation failed.");
      setQuestions(data.questions || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = () => {
    const doc = new jsPDF();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(15, 23, 42); // slate-900
    doc.text("Interview Question Set", 20, 25);
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105); // slate-600
    doc.text(`Generated for: ${role} (${experience})`, 20, 35);
    doc.text(`Topic: ${topic} | Difficulty: ${difficulty}`, 20, 40);
    doc.line(20, 45, 190, 45);

    let y = 55;
    questions.forEach((q, i) => {
      if (y > 250) {
        doc.addPage();
        y = 30;
      }
      doc.setFont("helvetica", "bold");
      doc.setTextColor(30, 41, 59); // slate-800
      doc.text(`${i + 1}. ${q.question}`, 20, y);
      y += 8;
      
      doc.setFont("helvetica", "normal");
      doc.setTextColor(51, 65, 85); // slate-700
      const answerLines = doc.splitTextToSize(`Model Answer: ${q.answer}`, 160);
      doc.text(answerLines, 25, y);
      y += (answerLines.length * 6) + 4;

      doc.setFont("helvetica", "italic");
      doc.setTextColor(79, 70, 229); // indigo-600
      const tipLines = doc.splitTextToSize(`Preparation Tip: ${q.tip}`, 160);
      doc.text(tipLines, 25, y);
      y += (tipLines.length * 6) + 12;
    });

    doc.save(`PrepWise_Interview_${topic.replace(/\s+/g, '_')}.pdf`);
  };

  return (
    <div className="min-h-screen bg-[#fcfdfe] text-slate-700 selection:bg-blue-100 pb-24">
      {/* ── Navbar ── */}
      <nav className="border-b border-slate-100 bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
              <GraduationCap size={18} />
            </div>
            <span className="font-bold text-slate-900 tracking-tight">PrepWise AI</span>
          </div>
          <div className="flex gap-4">
             <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest hidden sm:block pt-1">Academic Resource</span>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-6">
        <header className="pt-16 pb-12 text-center">
          <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-1.5 rounded-full mb-6 font-bold text-[11px] tracking-widest uppercase border border-blue-100">
            Professional Education Tools
          </div>
          <h1 className="text-5xl font-black text-slate-900 tracking-tight leading-tight mb-4">
            Curated <span className="text-blue-600">Interview</span> Preparation
          </h1>
          <p className="text-slate-500 text-lg max-w-2xl mx-auto font-medium">
            Generate high-quality, topic-specific interview questions. Tailored to your resume and experience level.
          </p>
        </header>

        <section className="mb-12">
          <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              {/* Role */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1 flex gap-2 items-center">
                  <BookOpen size={14} className="text-blue-500" /> Target Role
                </label>
                <input 
                  type="text" required placeholder="e.g. Software Engineer" value={role} 
                  onChange={e => setRole(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400 font-medium"
                />
              </div>

              {/* Experience */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Experience Level</label>
                <select 
                  required value={experience} onChange={e => setExperience(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all cursor-pointer font-medium appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2224%22%20height%3D%2224%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%2364748b%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpolyline%20points%3D%226%209%2012%2015%2018%209%22%3E%3C%2Fpolyline%3E%3C%2Fsvg%3E')] bg-[length:20px_20px] bg-[right_1.25rem_center] bg-no-repeat"
                >
                  <option value="" disabled>Select Level...</option>
                  {EXPERIENCE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>

              {/* Topic */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Question Topic</label>
                <input 
                  type="text" required placeholder="e.g. Data Science, React, System Design" value={topic}
                  onChange={e => setTopic(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400 font-medium"
                />
              </div>

              {/* Difficulty */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Difficulty Level</label>
                <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
                  {DIFFICULTY_OPTIONS.map(opt => (
                    <button
                      key={opt} type="button" onClick={() => setDifficulty(opt)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all
                        ${difficulty === opt ? 'bg-white text-blue-600 shadow-sm border border-slate-200' : 'text-slate-400 hover:text-slate-600'}`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Resume */}
              <div className="md:col-span-2 space-y-2">
                <div className="flex justify-between items-end mb-1 px-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Resume Context (Optional)</label>
                  <button 
                    type="button" onClick={() => fileInputRef.current?.click()}
                    className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1.5 transition-colors"
                  >
                    <Upload size={14} /> {isParsing ? "Parsing..." : "Upload PDF/TXT"}
                  </button>
                  <input type="file" ref={fileInputRef} className="hidden" accept=".pdf,.txt" onChange={handleFileUpload} />
                </div>
                <textarea 
                  placeholder="Paste your profile or resume here to tailor the questions..."
                  value={resumeText} onChange={e => setResumeText(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 h-32 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400 font-medium resize-none shadow-inner"
                />
              </div>
            </div>

            <button 
              type="submit" disabled={loading || isParsing}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-2xl transition-all shadow-xl shadow-blue-200 flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {loading ? <Loader2 className="animate-spin" size={20} /> : "Design My Interview Questions"}
            </button>
          </form>
        </section>

        {error && (
          <div className="flex items-center gap-3 p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-2xl mb-10">
            <AlertCircle size={20} />
            <p className="text-sm font-bold">{error}</p>
          </div>
        )}

        {questions.length > 0 && (
          <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
            <div className="flex items-center justify-between border-b border-slate-200 pb-8 flex-wrap gap-4">
              <div>
                <h3 className="text-2xl font-black text-slate-900 mb-1">Your Question Set</h3>
                <p className="text-sm text-slate-500 font-medium flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                  {topic} • {difficulty} Prep
                </p>
              </div>
              <div className="flex gap-4">
                <button 
                  onClick={handleSubmit} disabled={loading}
                  className="p-3 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-blue-600 hover:border-blue-200 transition-all shadow-sm" title="Regenerate"
                >
                  <RotateCcw size={18} className={loading ? "animate-spin" : ""} />
                </button>
                <button 
                  onClick={downloadPDF}
                  className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all shadow-lg hover:shadow-indigo-100"
                >
                  <Download size={14} /> Download PDF
                </button>
              </div>
            </div>

            <div className="space-y-6">
              {questions.map((q, i) => <QuestionCard key={i} q={q} index={i} />)}
            </div>
            
            <footer className="text-center pt-8 border-t border-slate-100 pb-16">
              <p className="text-slate-400 text-xs font-bold tracking-widest uppercase mb-4">PrepWise Academic Agent</p>
              <div className="flex justify-center gap-4 text-slate-300">
                <GraduationCap size={20} />
                <BookOpen size={20} />
              </div>
            </footer>
          </div>
        )}
      </div>
    </div>
  );
}
