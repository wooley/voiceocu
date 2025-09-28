import React, { useMemo } from 'react';
import { Sound } from '../../App';

interface DirectoryTreeProps {
  sounds: Sound[];
  currentFolder: string;
  onChangeFolder: (folder: string) => void;
  hiddenDirs?: string[];
  onToggleHidden?: (dir: string) => void;
}

type TreeNode = {
  name: string;
  path: string;
  children: Map<string, TreeNode>;
  count: number;
};

function buildTree(sounds: Sound[]): TreeNode {
  const root: TreeNode = { name: '', path: '', children: new Map(), count: 0 };
  for (const s of sounds) {
    const dir = (s.dir || '').replace(/^\/+|\/+$/g, '');
    const parts = dir ? dir.split('/') : [];
    let node = root;
    node.count += 1;
    let path = '';
    for (const part of parts) {
      path = path ? `${path}/${part}` : part;
      if (!node.children.has(part)) {
        node.children.set(part, { name: part, path, children: new Map(), count: 0 });
      }
      node = node.children.get(part)!;
      node.count += 1;
    }
  }
  return root;
}

function renderNode(node: TreeNode, depth: number, currentFolder: string, onChangeFolder: (f: string) => void, collapsed: Set<string>, toggle: (p: string) => void, hiddenDirs: string[] = [], onToggleHidden?: (dir: string) => void): JSX.Element[] {
  const elements: JSX.Element[] = [];
  const entries = Array.from(node.children.values()).sort((a, b) => a.name.localeCompare(b.name));
  for (const child of entries) {
    const isActive = currentFolder === child.path;
    const isCollapsed = collapsed.has(child.path);
    const isHidden = hiddenDirs.includes(child.path);
    elements.push(
      <div key={child.path} style={{ display: 'flex', alignItems: 'center', gap: 6, paddingLeft: depth * 12 }}>
        <span style={{ cursor: 'pointer', transition: 'transform 0.15s ease', display: 'inline-block', transform: isCollapsed ? 'rotate(0deg)' : 'rotate(90deg)' }} onClick={() => toggle(child.path)}>▶</span>
        <div style={{ cursor: 'pointer', color: isActive ? '#60a5fa' : (isHidden ? '#6b7280' : '#cbd5e1'), padding: '4px 6px', borderRadius: 6, background: isActive ? '#0b1223' : 'transparent', flex: 1, textDecoration: isHidden ? 'line-through' : 'none' }} onClick={() => onChangeFolder(child.path)}>
          📁 {child.name}
        </div>
        <div style={{ color: '#9aa4b2' }}>{child.count}</div>
        {onToggleHidden && (
          <button style={{ marginLeft: 6 }} onClick={(e) => { e.stopPropagation(); onToggleHidden(child.path); }}>
            {isHidden ? 'Show' : 'Hide'}
          </button>
        )}
      </div>
    );
    if (!isCollapsed) {
      elements.push(...renderNode(child, depth + 1, currentFolder, onChangeFolder, collapsed, toggle, hiddenDirs, onToggleHidden));
    }
  }
  return elements;
}

function DirectoryTree({ sounds, currentFolder, onChangeFolder, hiddenDirs = [], onToggleHidden }: DirectoryTreeProps) {
  const tree = useMemo(() => buildTree(sounds), [sounds]);
  const [collapsed, setCollapsed] = React.useState<Set<string>>(new Set());
  const toggle = (p: string) => setCollapsed(prev => {
    const n = new Set(prev);
    if (n.has(p)) n.delete(p); else n.add(p);
    return n;
  });
  return (
    <div>
      <div style={{ position: 'sticky', top: 0, background: 'transparent', paddingBottom: 6, zIndex: 1, display: 'flex', gap: '0.5rem' }}>
        <button onClick={() => onChangeFolder('')}>All</button>
        {currentFolder && <button onClick={() => {
          const parent = currentFolder.replace(/\/+$/,'').split('/').slice(0, -1).join('/');
          onChangeFolder(parent);
        }}>Up</button>}
      </div>
      <div style={{ paddingBottom: 48 }}>
        {renderNode(tree, 0, currentFolder, onChangeFolder, collapsed, toggle, hiddenDirs, onToggleHidden)}
        {Array.from(tree.children.keys()).length === 0 && (
          <p style={{ opacity: 0.8 }}>No folders yet. Import a folder to see structure.</p>
        )}
      </div>
    </div>
  );
}

export default DirectoryTree;


