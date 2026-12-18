export default function StoryCopy({ text }: { text: string }) {
  return <span className="block space-y-5 whitespace-pre-line">
    {text.split(/\n\s*\n/).map((paragraph, index) => {
      if (paragraph.trim() === "You are the RESULT.") {
        return <span key={index} className="block pt-1 text-[1.25em] font-medium tracking-tight text-white">
          You are the <span className="result-wordmark text-[1.35em] text-[#ffdf00]">RESULT</span>.
        </span>
      }
      const lead = index === 0 && paragraph.match(/^.{12,85}?[.!?](?=\s|$)/)?.[0]
      return <span key={index} className="block text-white/85">
        {lead && <strong className="mb-4 block text-balance text-[1.4em] font-semibold leading-tight tracking-tight text-white">{lead}</strong>}
        {lead ? paragraph.slice(lead.length).trimStart() : paragraph}
      </span>
    })}
  </span>
}
