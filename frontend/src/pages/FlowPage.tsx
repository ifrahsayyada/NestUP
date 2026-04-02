import { useCallback, useEffect } from 'react';
import {
  ReactFlow,
  type Node,
  type Edge,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import api from '../lib/api';

interface WorkItemRef { id: string; title: string; progress: number; status: string; }
interface DepRef { predecessorId: string; successorId: string; type: string; threshold: number; }

export default function FlowPage() {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const buildGraph = useCallback(async () => {
    const [itemsRes, depsRes] = await Promise.all([
      api.get('/work-items'),
      api.get('/dependencies'),
    ]);
    const items: WorkItemRef[] = itemsRes.data;
    const deps: DepRef[] = depsRes.data;

    const statusColor = (s: string) => {
      if (s === 'done') return '#00d4aa';
      if (s === 'in-progress') return '#f39c12';
      return '#e74c3c';
    };

    const cols = 3;
    const newNodes: Node[] = items.map((item, i) => ({
      id: item.id,
      position: { x: (i % cols) * 280 + 50, y: Math.floor(i / cols) * 160 + 50 },
      data: {
        label: (
          <div style={{ padding: '8px 12px', minWidth: 180 }}>
            <div style={{ fontWeight: 700, fontSize: '0.85rem', marginBottom: 4 }}>{item.title}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: '0.7rem', color: '#9090b0' }}>{item.status}</span>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: statusColor(item.status) }}>{item.progress}%</span>
            </div>
            <div style={{ height: 4, borderRadius: 2, background: '#2a2a44', marginTop: 6 }}>
              <div style={{ height: '100%', borderRadius: 2, background: statusColor(item.status), width: `${item.progress}%`, transition: 'width 0.3s' }} />
            </div>
          </div>
        ),
      },
      style: {
        background: '#1a1a2e',
        border: `2px solid ${statusColor(item.status)}`,
        borderRadius: 12,
        color: '#e8e8f0',
        fontSize: '0.8rem',
      },
    }));

    const newEdges: Edge[] = deps.map((dep, i) => ({
      id: `e-${i}`,
      source: dep.predecessorId,
      target: dep.successorId,
      label: dep.type === 'full' ? 'FULL' : `≥${dep.threshold}%`,
      labelStyle: { fill: '#9090b0', fontSize: 11, fontWeight: 600 },
      labelBgStyle: { fill: '#12121a', fillOpacity: 0.9 },
      labelBgPadding: [6, 4] as [number, number],
      labelBgBorderRadius: 4,
      style: { stroke: '#00d4aa', strokeWidth: 2 },
      animated: true,
      markerEnd: { type: MarkerType.ArrowClosed, color: '#00d4aa' },
    }));

    setNodes(newNodes);
    setEdges(newEdges);
  }, []);

  useEffect(() => { buildGraph(); }, [buildGraph]);

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Process Flow</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.25rem' }}>Interactive dependency graph visualization</p>
      </div>
      <div style={{ height: 'calc(100vh - 160px)', background: 'var(--bg-secondary)', borderRadius: 12, border: '1px solid var(--border)', overflow: 'hidden' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
          style={{ background: '#0a0a0f' }}
        >
          <Background color="#2a2a44" gap={20} />
          <Controls style={{ background: '#1a1a2e', borderColor: '#2a2a44' }} />
          <MiniMap style={{ background: '#12121a' }} nodeColor="#00d4aa" maskColor="rgba(0,0,0,0.7)" />
        </ReactFlow>
      </div>
    </div>
  );
}
