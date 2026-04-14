import type { Collaborator } from "@/types/wiki";

export function CollaboratorStack({ collaborators }: { collaborators: Collaborator[] }) {
  const visibleCollaborators = collaborators.slice(0, 4);
  const extraCount = Math.max(0, collaborators.length - visibleCollaborators.length);

  return (
    <div className="flex items-center">
      {visibleCollaborators.map((item, index) => (
        <div
          key={item.id}
          className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white text-sm font-semibold text-white first:ml-0"
          style={{ backgroundColor: item.color, zIndex: visibleCollaborators.length - index }}
          title={item.name}
        >
          {item.initials}
        </div>
      ))}
      {extraCount > 0 && (
        <div className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-slate-100 text-xs font-semibold text-slate-600">
          +{extraCount}
        </div>
      )}
    </div>
  );
}
