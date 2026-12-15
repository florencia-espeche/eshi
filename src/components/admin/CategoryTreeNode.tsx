'use client'

import Link from 'next/link'
import { useState } from 'react'

export interface CategoryNode {
  id: string; name: string; nameEs: string | null; slug: string
  sortOrder: number; parentId: string | null; children: CategoryNode[]
}

export function CategoryTreeNode({ node, depth, onDelete }: {
  node:     CategoryNode
  depth:    number
  onDelete: (id: string, name: string) => void
}) {
  const [open,    setOpen]    = useState(depth < 1)
  const [showAct, setShowAct] = useState(false)
  const hasChildren = node.children.length > 0

  return (
    <div>
      <div
        className="border-b border-dior-gray-100 hover:bg-dior-gray-50 group"
        style={{ paddingLeft: `${8 + depth * 20}px` }}>

        {/* Main row */}
        <div className="flex items-center gap-2 py-2.5 pr-3">
          {/* Expand toggle */}
          {hasChildren ? (
            <button onClick={() => setOpen(o => !o)}
              className="w-5 h-5 flex items-center justify-center text-dior-gray-400 hover:text-dior-black shrink-0">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                style={{ transform: open ? 'rotate(90deg)' : 'rotate(0)', transition: 'transform 0.15s' }}>
                <path d="m9 18 6-6-6-6"/>
              </svg>
            </button>
          ) : (
            <span className="w-5 shrink-0"/>
          )}

          {/* Name + slug */}
          <div className="flex-1 min-w-0">
            <span className="font-body text-sm text-dior-black">{node.name}</span>
            {node.nameEs && <span className="text-dior-gray-400 text-xs ml-1.5">({node.nameEs})</span>}
            {/* Slug on mobile below name */}
            <p className="sm:hidden font-body text-[11px] text-dior-gray-400">{node.slug}</p>
          </div>

          {/* Slug — desktop only */}
          <span className="hidden sm:block label-dior text-[9px] text-dior-gray-400 shrink-0">{node.slug}</span>

          {/* Actions — desktop inline */}
          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
            <Link href={`/admin/categories/new?parentId=${node.id}`}
              className="label-dior text-[10px] border border-dior-gray-200 hover:border-dior-black text-dior-gray-500 hover:text-dior-black px-2 py-1 transition-colors">
              + Sub
            </Link>
            <Link href={`/admin/categories/${node.id}`}
              className="label-dior text-[10px] border border-dior-gray-300 hover:border-dior-black px-3 py-1 transition-colors">
              Editar
            </Link>
            <button onClick={() => onDelete(node.id, node.name)}
              className="label-dior text-[10px] border border-red-200 hover:border-red-500 text-red-400 hover:text-red-600 px-3 py-1 transition-colors">
              Eliminar
            </button>
          </div>

          {/* Actions toggle — mobile */}
          <button onClick={() => setShowAct(s => !s)}
            className="sm:hidden p-1.5 text-dior-gray-400 hover:text-dior-black shrink-0">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="5" r="1" fill="currentColor"/>
              <circle cx="12" cy="12" r="1" fill="currentColor"/>
              <circle cx="12" cy="19" r="1" fill="currentColor"/>
            </svg>
          </button>
        </div>

        {/* Mobile actions panel */}
        {showAct && (
          <div className="sm:hidden flex gap-2 pb-2.5 pl-7 pr-3 flex-wrap">
            <Link href={`/admin/categories/new?parentId=${node.id}`}
              onClick={() => setShowAct(false)}
              className="label-dior text-[10px] border border-dior-gray-200 hover:border-dior-black text-dior-gray-500 px-3 py-1.5 transition-colors">
              + Subcategoria
            </Link>
            <Link href={`/admin/categories/${node.id}`}
              onClick={() => setShowAct(false)}
              className="label-dior text-[10px] border border-dior-gray-300 hover:border-dior-black px-3 py-1.5 transition-colors">
              Editar
            </Link>
            <button onClick={() => { setShowAct(false); onDelete(node.id, node.name) }}
              className="label-dior text-[10px] border border-red-200 hover:border-red-500 text-red-400 hover:text-red-600 px-3 py-1.5 transition-colors">
              Eliminar
            </button>
          </div>
        )}
      </div>

      {/* Children */}
      {open && hasChildren && node.children.map(child => (
        <CategoryTreeNode key={child.id} node={child} depth={depth + 1} onDelete={onDelete}/>
      ))}
    </div>
  )
}
