import prisma from "../lib/prisma";

/**
 * Checks if adding the edge (predecessorId -> successorId) would create a cycle.
 * Uses a DFS from successorId; if we can reach predecessorId, it's a cycle.
 */
export async function wouldCreateCycle(
  predecessorId: string,
  successorId: string
): Promise<boolean> {
  // If they are the same node, it's an immediate cycle
  if (predecessorId === successorId) return true;

  // BFS/DFS from successorId through its successors
  const visited = new Set<string>();
  const queue = [successorId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visited.has(current)) continue;
    visited.add(current);

    const outgoing = await prisma.dependency.findMany({
      where: { predecessorId: current },
      select: { successorId: true },
    });

    for (const dep of outgoing) {
      if (dep.successorId === predecessorId) return true;
      queue.push(dep.successorId);
    }
  }
  return false;
}

/**
 * After a work item's progress/status changes, check all its direct successors.
 * If a successor's dependency conditions are all satisfied, auto-unblock it.
 */
export async function cascadeUnblock(workItemId: string): Promise<void> {
  const updatedItem = await prisma.workItem.findUnique({
    where: { id: workItemId },
  });
  if (!updatedItem) return;

  const outgoing = await prisma.dependency.findMany({
    where: { predecessorId: workItemId },
    select: { successorId: true },
  });

  for (const { successorId } of outgoing) {
    const successor = await prisma.workItem.findUnique({
      where: { id: successorId },
    });
    if (!successor || successor.status === "done") continue;

    const incomingDeps = await prisma.dependency.findMany({
      where: { successorId },
      include: { predecessor: true },
    });

    const allMet = incomingDeps.every((dep) => {
      if (dep.type === "full") return dep.predecessor.progress >= 100;
      return dep.predecessor.progress >= dep.threshold;
    });

    if (allMet && successor.status === "blocked") {
      await prisma.workItem.update({
        where: { id: successorId },
        data: { status: "in-progress" },
      });
      // Recurse in case this unblocking cascades further
      await cascadeUnblock(successorId);
    }
  }
}
