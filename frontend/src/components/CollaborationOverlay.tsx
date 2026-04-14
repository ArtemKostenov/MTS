import type { Collaborator } from "@/types/wiki";

const positions = [
  { top: 116, left: 188 },
  { top: 262, left: 270 },
  { top: 438, left: 420 },
];

export function CollaborationOverlay({ collaborators }: { collaborators: Collaborator[] }) {
  return (
    <>
      {collaborators.slice(0, 3).map((collaborator, index) => (
        <div
          key={collaborator.id}
          className="pointer-events-none absolute z-10"
          style={{ top: positions[index]?.top ?? 0, left: positions[index]?.left ?? 0 }}
        >
          <div className="h-12 w-0.5" style={{ backgroundColor: collaborator.color }} />
          <div
            className="rounded-lg px-2 py-1 text-xs font-semibold text-white shadow-panel"
            style={{ backgroundColor: collaborator.color }}
          >
            {collaborator.name}
          </div>
        </div>
      ))}
    </>
  );
}
