const families = [[
  { id: "result-puffer-black", label: "Black" },
  { id: "result-puffer-red", label: "Red" },
], [
  { id: "result-skull-cap-black", label: "Black" },
  { id: "result-skull-cap-white", label: "White" },
], [
  { id: "stop-copying-tee", label: "Black" },
  { id: "stop-copying-tee-white", label: "White" },
], [
  { id: "stack-check-white", label: "White" },
  { id: "stack-check-black", label: "Black" },
]]

export function teeColors(id: string) {
  return families.find(group => group.some(color => color.id === id))
}

export default function TeeColorTags({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const colors = teeColors(value)
  if (!colors) return null
  return <fieldset className="tee-colors">
    <legend>Color</legend>
    {colors.map(color => <button key={color.id} type="button" data-color={color.label}
      aria-pressed={color.id === value} onClick={() => onChange(color.id)}>{color.label}</button>)}
  </fieldset>
}
