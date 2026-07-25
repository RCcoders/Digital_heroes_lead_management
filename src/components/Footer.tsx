export default function Footer() {
  return (
    <footer className="border-t border-border bg-surface py-5 px-4">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-ink flex items-center justify-center">
            <div className="w-1.5 h-1.5 rounded-full bg-sage-DEFAULT" />
          </div>
          <span className="font-medium text-ink">Pulse</span>
        </div>
        <p>
          Built for{" "}
          <a
            href="https://digitalheroesco.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sage hover:text-sage-dark font-medium underline underline-offset-2 transition-colors"
          >
            Digital Heroes Training Task
          </a>
          {" "}·{" "}
          <a
            href="https://pulse-leads.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sage hover:text-sage-dark transition-colors"
          >
            Live demo
          </a>
        </p>
      </div>
    </footer>
  );
}
