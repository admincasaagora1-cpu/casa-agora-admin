'use client'

import { useState, useActionState } from 'react'
import { openCashRegister, closeCashRegister } from '@/lib/actions/cash'

export function CashRegister({
  openRegister, history,
}: {
  openRegister: Record<string, any> | null
  history: Array<Record<string, any>>
}) {
  const [result, setResult] = useState<{ expectedAmount: number; difference: number } | null>(null)

  const [openError, openAction, openPending] = useActionState(async (_: string | null, formData: FormData) => {
    try {
      await openCashRegister(formData)
      return null
    } catch (e: any) { return e.message }
  }, null)

  const [closeError, closeAction, closePending] = useActionState(async (_: string | null, formData: FormData) => {
    try {
      const res = await closeCashRegister(formData)
      setResult(res)
      return null
    } catch (e: any) { return e.message }
  }, null)

  if (result) {
    return (
      <div className="bg-white rounded-xl border border-border p-6 max-w-lg space-y-4">
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
          <p className="font-medium text-emerald-800">Caja cerrada</p>
          <div className="mt-2 space-y-1 text-sm text-emerald-700">
            <p>Esperado: ${result.expectedAmount.toLocaleString('es-CO')}</p>
            <p>Diferencia: <span className={result.difference >= 0 ? 'text-emerald-600' : 'text-red-600'}>
              {result.difference >= 0 ? '+' : ''}{result.difference.toLocaleString('es-CO')}
            </span></p>
          </div>
        </div>
        <button onClick={() => setResult(null)}
          className="w-full bg-accent text-accent-foreground py-2 rounded-lg text-sm font-medium">
          Nueva apertura
        </button>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="space-y-4">
        {openRegister ? (
          <div className="bg-white rounded-xl border border-border p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Caja abierta</h3>
              <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-medium">Abierta</span>
            </div>
            <div className="space-y-2 text-sm mb-4">
              <p>Apertura: <strong>${Number(openRegister.opening_amount).toLocaleString('es-CO')}</strong></p>
              <p>Abierta: {new Date(openRegister.opened_at).toLocaleString('es-CO')}</p>
            </div>

            <form action={closeAction} className="space-y-3 border-t border-border pt-4">
              <h4 className="font-medium text-sm">Cerrar caja</h4>
              <div>
                <label className="block text-sm font-medium mb-1">Monto final en efectivo</label>
                <input name="closing_amount" type="number" step="100" required
                  className="w-full px-3 py-2 border border-border rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Notas</label>
                <input name="notes" className="w-full px-3 py-2 border border-border rounded-lg text-sm" />
              </div>
              {closeError && <p className="text-sm text-destructive">{closeError}</p>}
              <button type="submit" disabled={closePending}
                className="w-full bg-amber-600 text-white py-2 rounded-lg text-sm font-medium disabled:opacity-50">
                {closePending ? 'Cerrando...' : 'Cerrar caja y generar arqueo'}
              </button>
            </form>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-border p-6">
            <h3 className="font-semibold mb-4">Abrir caja</h3>
            <form action={openAction} className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">Monto inicial en efectivo</label>
                <input name="opening_amount" type="number" step="100" defaultValue="0"
                  className="w-full px-3 py-2 border border-border rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Notas</label>
                <input name="notes" className="w-full px-3 py-2 border border-border rounded-lg text-sm" />
              </div>
              {openError && <p className="text-sm text-destructive">{openError}</p>}
              <button type="submit" disabled={openPending}
                className="w-full bg-accent text-accent-foreground py-2 rounded-lg text-sm font-medium disabled:opacity-50">
                Abrir caja
              </button>
            </form>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-border p-6">
        <h3 className="font-semibold mb-4">Historial de cierres</h3>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin registros</p>
        ) : (
          <div className="space-y-2">
            {history.map((h: any) => (
              <div key={h.id} className="flex items-center justify-between text-sm py-2 border-b border-border last:border-0">
                <div>
                  <p className="text-xs text-muted-foreground">{new Date(h.opened_at).toLocaleDateString('es-CO')}</p>
                  <p className={h.status === 'open' ? 'text-emerald-600' : ''}>
                    {h.status === 'open' ? 'Abierta' : 'Cerrada'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-medium">${Number(h.opening_amount).toLocaleString('es-CO')}</p>
                  {h.difference != null && (
                    <p className={`text-xs ${h.difference >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      Dif: {h.difference >= 0 ? '+' : ''}{h.difference.toLocaleString('es-CO')}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
