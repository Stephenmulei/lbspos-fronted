export default function Receipt({ result, cashierName, onNewSale }) {
  const tx = result.transaction;
  const items = result.cartSnapshot || result.items || [];

  return (
    <div className="p-6 flex flex-col items-center">
      <div className="print:block hidden fixed inset-0 bg-white" />

      <div className="w-full max-w-sm bg-white text-black rounded-lg p-6 font-mono text-sm" id="receipt">
        <div className="text-center mb-4">
          <p className="font-display font-bold text-lg">LBS POS</p>
          <p className="text-xs text-gray-500">{result.branchName || 'LBS Branch'}</p>
          <p className="text-xs text-gray-500">{new Date().toLocaleString()}</p>
        </div>

        <hr className="border-dashed border-gray-400 my-2" />

        <div className="space-y-1">
          {items.map((item, i) => (
            <div key={i} className="flex justify-between">
              <span>{item.name} x{item.quantity}</span>
              <span>{(item.unit_price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
        </div>

        <hr className="border-dashed border-gray-400 my-2" />

        <div className="space-y-1">
          <div className="flex justify-between"><span>Subtotal</span><span>{Number(tx.subtotal).toFixed(2)}</span></div>
          <div className="flex justify-between"><span>VAT</span><span>{Number(tx.vat_amount).toFixed(2)}</span></div>
          {Number(tx.discount_amount) > 0 && (
            <div className="flex justify-between"><span>Discount</span><span>-{Number(tx.discount_amount).toFixed(2)}</span></div>
          )}
          <div className="flex justify-between font-bold text-base pt-1"><span>TOTAL</span><span>KES {Number(tx.total).toFixed(2)}</span></div>
        </div>

        <hr className="border-dashed border-gray-400 my-2" />

        <p className="text-xs">Payment: {tx.payment_method.toUpperCase()}</p>
        {result.customerSnapshot && <p className="text-xs">Customer: {result.customerSnapshot.name}</p>}
        <p className="text-xs">Cashier: {cashierName}</p>
        <p className="text-xs text-gray-400 mt-2">TXN: {tx.id}</p>

        <p className="text-center text-xs mt-4">Thank you for shopping with us!</p>
      </div>

      <div className="flex gap-3 mt-6 print:hidden">
        <button
          onClick={() => window.print()}
          className="bg-marigold-600 hover:bg-marigold-500 px-4 py-2 rounded-lg text-sm"
        >
          Print Receipt
        </button>
        <button
          onClick={onNewSale}
          className="bg-ink-700 hover:bg-ink-600 px-4 py-2 rounded-lg text-sm"
        >
          New Sale
        </button>
      </div>
    </div>
  );
}
