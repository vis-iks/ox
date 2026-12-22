/**
 * The node editor's graph model and its edits, as pure functions: every edit returns a new model,
 * so the component can emit it and a page can keep or undo it.
 */

/** From one node's output port to another node's input port, by node id. */
interface EdgeRef {
  readonly from: string;
  readonly to: string;
}

/** One cycle as a node path that starts and ends on the same node, or `null` for a DAG. */
export function findCycle(nodeIds: readonly string[], edges: readonly EdgeRef[]): string[] | null {
  const next = new Map<string, string[]>();
  for (const edge of edges) next.set(edge.from, [...(next.get(edge.from) ?? []), edge.to]);
  const state = new Map<string, 'open' | 'done'>();
  const path: string[] = [];

  const visit = (id: string): string[] | null => {
    state.set(id, 'open');
    path.push(id);
    for (const to of next.get(id) ?? []) {
      const s = state.get(to);
      if (s === 'open') return [...path.slice(path.indexOf(to)), to];
      if (!s) {
        const found = visit(to);
        if (found) return found;
      }
    }
    path.pop();
    state.set(id, 'done');
    return null;
  };

  for (const id of nodeIds) {
    if (!state.has(id)) {
      const found = visit(id);
      if (found) return found;
    }
  }
  return null;
}

/** Nodes with no edge at all. */
export function isolatedNodes(nodeIds: readonly string[], edges: readonly EdgeRef[]): string[] {
  const linked = new Set(edges.flatMap((edge) => [edge.from, edge.to]));
  return nodeIds.filter((id) => !linked.has(id));
}

/** A kind of node the palette offers (a trigger, a condition, an action). */
export interface NodeKind {
  readonly kind: string;
  /** Translated name, shown in the palette and as a new node's label. */
  readonly label: string;
  /** PrimeIcons name (`pi-bolt`), or the whole class list (`pi pi-bolt`, another icon font). */
  readonly icon: string;
  /** Has an input port (can be connected to). A trigger has none. */
  readonly input: boolean;
  /** Has an output port (can connect onwards). */
  readonly output: boolean;
}

/** A node on the canvas: its kind, its name and where it sits. */
export interface EditorNode {
  readonly id: string;
  readonly kind: string;
  readonly label: string;
  /** Top-left corner, world px. */
  readonly x: number;
  readonly y: number;
}

/** From one node's output port to another node's input port. */
export interface EditorEdge {
  readonly id: string;
  readonly from: string;
  readonly to: string;
}

/** The whole graph: what the editor shows and every edit returns a new one of. */
export interface NodeGraphModel {
  readonly nodes: readonly EditorNode[];
  readonly edges: readonly EditorEdge[];
}

/** Why a connection is refused. */
export type ConnectRefusal = 'self' | 'duplicate' | 'noOutput' | 'noInput' | 'missing';

/** What is wrong with the graph: a cycle, or a node with no link. */
export type GraphIssue = { readonly kind: 'cycle'; readonly nodeIds: readonly string[] } | { readonly kind: 'unconnected'; readonly nodeId: string };

/** A node's default width in world pixels. */
export const NODE_WIDTH = 168;
/** A node's default height in world pixels. */
export const NODE_HEIGHT = 44;

/** A node's size in world pixels. */
export interface NodeSize {
  readonly width: number;
  readonly height: number;
}

/** The icon's classes: `pi-bolt` gets the `pi` font, a whole class list stays as it is. */
export function iconClasses(icon: string): string {
  return icon.includes(' ') ? icon : `pi ${icon}`;
}

/** Where an edge leaves a node: the middle of its right edge. */
export function outPort(node: EditorNode, size: NodeSize = { width: NODE_WIDTH, height: NODE_HEIGHT }): { x: number; y: number } {
  return { x: node.x + size.width, y: node.y + size.height / 2 };
}

/** Where an edge arrives at a node: the middle of its left edge. */
export function inPort(node: EditorNode, size: NodeSize = { width: NODE_WIDTH, height: NODE_HEIGHT }): { x: number; y: number } {
  return { x: node.x, y: node.y + size.height / 2 };
}

/** A horizontal S-curve from an output port to an input port (or the pointer). */
export function edgePath(a: { x: number; y: number }, b: { x: number; y: number }): string {
  const handle = Math.max(40, Math.abs(b.x - a.x) / 2);
  return `M${a.x},${a.y} C${a.x + handle},${a.y} ${b.x - handle},${b.y} ${b.x},${b.y}`;
}

/** A fresh id: `prefix-n` with n above every id of that shape in use. */
export function nextNodeId(model: NodeGraphModel, prefix = 'node'): string {
  let highest = 0;
  for (const node of model.nodes) {
    const match = new RegExp(`^${prefix}-(\\d+)$`).exec(node.id);
    if (match) highest = Math.max(highest, Number(match[1]));
  }
  return `${prefix}-${highest + 1}`;
}

/** The model with a new node of `kind` at `at` (rounded), named after the kind, with the next free id. */
export function addNode(model: NodeGraphModel, kind: NodeKind, at: { x: number; y: number }, id = nextNodeId(model)): NodeGraphModel {
  return { ...model, nodes: [...model.nodes, { id, kind: kind.kind, label: kind.label, x: Math.round(at.x), y: Math.round(at.y) }] };
}

/** The model with node `id` at a new place (rounded). */
export function moveNode(model: NodeGraphModel, id: string, x: number, y: number): NodeGraphModel {
  return { ...model, nodes: model.nodes.map((node) => (node.id === id ? { ...node, x: Math.round(x), y: Math.round(y) } : node)) };
}

/** Remove a node and every edge touching it. */
export function removeNode(model: NodeGraphModel, id: string): NodeGraphModel {
  return { nodes: model.nodes.filter((node) => node.id !== id), edges: model.edges.filter((edge) => edge.from !== id && edge.to !== id) };
}

/** The model without edge `edgeId`. */
export function removeEdge(model: NodeGraphModel, edgeId: string): NodeGraphModel {
  return { ...model, edges: model.edges.filter((edge) => edge.id !== edgeId) };
}

/** Why `from → to` cannot be connected, or `null` when it can. */
export function connectRefusal(model: NodeGraphModel, kinds: readonly NodeKind[], from: string, to: string): ConnectRefusal | null {
  const source = model.nodes.find((node) => node.id === from);
  const target = model.nodes.find((node) => node.id === to);
  if (!source || !target) return 'missing';
  if (from === to) return 'self';
  if (kinds.find((kind) => kind.kind === source.kind)?.output === false) return 'noOutput';
  if (kinds.find((kind) => kind.kind === target.kind)?.input === false) return 'noInput';
  if (model.edges.some((edge) => edge.from === from && edge.to === to)) return 'duplicate';
  return null;
}

/** Connect `from`'s output to `to`'s input; the same model when refused. */
export function connect(model: NodeGraphModel, kinds: readonly NodeKind[], from: string, to: string): NodeGraphModel {
  if (connectRefusal(model, kinds, from, to)) return model;
  return { ...model, edges: [...model.edges, { id: `${from}->${to}`, from, to }] };
}

/** What is wrong with the graph: a cycle (the first found), nodes with no link at all. */
export function validate(model: NodeGraphModel): GraphIssue[] {
  const ids = model.nodes.map((node) => node.id);
  const issues: GraphIssue[] = [];
  const cycle = findCycle(ids, model.edges);
  if (cycle) issues.push({ kind: 'cycle', nodeIds: cycle });
  if (ids.length > 1) for (const nodeId of isolatedNodes(ids, model.edges)) issues.push({ kind: 'unconnected', nodeId });
  return issues;
}

/** Where to drop a new node: the given point, nudged down until it overlaps no node. */
export function freeSpot(model: NodeGraphModel, at: { x: number; y: number }, size: NodeSize = { width: NODE_WIDTH, height: NODE_HEIGHT }): { x: number; y: number } {
  let { x, y } = at;
  for (let tries = 0; tries < 50; tries++) {
    const hit = model.nodes.some((node) => Math.abs(node.x - x) < size.width && Math.abs(node.y - y) < size.height + 8);
    if (!hit) break;
    x += 24;
    y += size.height + 16;
  }
  return { x, y };
}
