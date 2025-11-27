import { useState, useRef } from 'react'
import { Printer, Download, Eye, Mail, X } from 'lucide-react'

const ReceiptPrinter = ({ transaction, onClose }) => {
  const [showPreview, setShowPreview] = useState(false)
  const printRef = useRef()

  const handlePrint = () => {
    const printWindow = window.open('', '_blank')
    printWindow.document.write(`
      <html>
        <head>
          <title>Receipt-${transaction.transaction_number}</title>
          <style>
            body { font-family: 'Courier New', monospace; margin: 0; padding: 20px; }
            .receipt { max-width: 300px; margin: 0 auto; }
            .center { text-align: center; }
            .bold { font-weight: bold; }
            .border-dashed { border-top: 1px dashed #000; margin: 5px 0; }
            .flex { display: flex; justify-content: space-between; }
            .small { font-size: 0.8em; }
            .large { font-size: 1.2em; }
          </style>
        </head>
        <body>
          <div class="receipt">
            <div class="center">
              <h1>SwiftScan POS</h1>
              <p class="small">Your Store Name</p>
              <p class="small">123 Store Address</p>
              <p class="small">City, State 12345</p>
              <p class="small">Phone: (555) 123-4567</p>
              <div class="border-dashed"></div>
            </div>

            <div class="flex"><span>Receipt #:</span><span>${transaction.transaction_number}</span></div>
            <div class="flex"><span>Date:</span><span>${formatDate(transaction.created_at)}</span></div>
            <div class="flex"><span>Cashier:</span><span>${transaction.cashier_name || transaction.user?.username || 'Admin'}</span></div>
            ${transaction.customer_name ? `<div class="flex"><span>Customer:</span><span>${transaction.customer_name}</span></div>` : ''}

            <div class="border-dashed"></div>

            ${transaction.items.map(item => `
              <div>
                <div class="flex"><span>${item.product.name}</span><span>$${parseFloat(item.total_price).toFixed(2)}</span></div>
                <div class="small" style="margin-left: 10px;">${item.quantity} x $${parseFloat(item.unit_price).toFixed(2)}</div>
              </div>
            `).join('')}

            <div class="border-dashed"></div>

            <div class="flex"><span>Subtotal:</span><span>$${(parseFloat(transaction.total_amount) + parseFloat(transaction.discount_amount) - parseFloat(transaction.tax_amount)).toFixed(2)}</span></div>
            ${parseFloat(transaction.discount_amount) > 0 ? `<div class="flex"><span>Discount:</span><span>-$${parseFloat(transaction.discount_amount).toFixed(2)}</span></div>` : ''}
            ${parseFloat(transaction.tax_amount) > 0 ? `<div class="flex"><span>Tax:</span><span>$${parseFloat(transaction.tax_amount).toFixed(2)}</span></div>` : ''}
            <div class="border-dashed"></div>
            <div class="flex bold large"><span>TOTAL:</span><span>$${parseFloat(transaction.total_amount).toFixed(2)}</span></div>
            <div class="flex"><span>Payment:</span><span>${transaction.payment_method.toUpperCase()}</span></div>

            <div class="border-dashed"></div>

            <div class="center small">
              <p>Thank you for shopping with us!</p>
              <p>Please keep this receipt for your records</p>
              <p>Return Policy: 30 days with receipt</p>
              <p>Visit us online: www.yourstore.com</p>
            </div>
          </div>
        </body>
      </html>
    `)
    printWindow.document.close()
    printWindow.print()
    printWindow.close()
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString()
  }

  const Receipt = () => (
    <div className="bg-white p-6 max-w-sm mx-auto font-mono text-sm">
      {/* Header */}
      <div className="text-center mb-6">
        <h1 className="text-lg font-bold">SwiftScan POS</h1>
        <p className="text-xs">Your Store Name</p>
        <p className="text-xs">123 Store Address</p>
        <p className="text-xs">City, State 12345</p>
        <p className="text-xs">Phone: (555) 123-4567</p>
        <div className="border-t border-dashed border-gray-400 my-2"></div>
      </div>

      {/* Transaction Info */}
      <div className="mb-4">
        <div className="flex justify-between">
          <span>Receipt #:</span>
          <span>{transaction.transaction_number}</span>
        </div>
        <div className="flex justify-between">
          <span>Date:</span>
          <span>{formatDate(transaction.created_at)}</span>
        </div>
        <div className="flex justify-between">
          <span>Cashier:</span>
          <span>{transaction.cashier_name || transaction.user?.username || 'Admin'}</span>
        </div>
        {transaction.customer_name && (
          <div className="flex justify-between">
            <span>Customer:</span>
            <span>{transaction.customer_name}</span>
          </div>
        )}
        {transaction.customer_phone && (
          <div className="flex justify-between">
            <span>Phone:</span>
            <span>{transaction.customer_phone}</span>
          </div>
        )}
      </div>

      <div className="border-t border-dashed border-gray-400 my-2"></div>

      {/* Items */}
      <div className="mb-4">
        {transaction.items.map((item, index) => (
          <div key={index} className="mb-2">
            <div className="flex justify-between">
              <span className="truncate mr-2">{item.product.name}</span>
              <span>${parseFloat(item.total_price).toFixed(2)}</span>
            </div>
            <div className="text-xs text-gray-600 ml-2">
              {item.quantity} x ${parseFloat(item.unit_price).toFixed(2)}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-dashed border-gray-400 my-2"></div>

      {/* Totals */}
      <div className="mb-4">
        <div className="flex justify-between">
          <span>Subtotal:</span>
          <span>${(parseFloat(transaction.total_amount) + parseFloat(transaction.discount_amount) - parseFloat(transaction.tax_amount)).toFixed(2)}</span>
        </div>
        {parseFloat(transaction.discount_amount) > 0 && (
          <div className="flex justify-between">
            <span>Discount:</span>
            <span>-${parseFloat(transaction.discount_amount).toFixed(2)}</span>
          </div>
        )}
        {parseFloat(transaction.tax_amount) > 0 && (
          <div className="flex justify-between">
            <span>Tax:</span>
            <span>${parseFloat(transaction.tax_amount).toFixed(2)}</span>
          </div>
        )}
        <div className="border-t border-dashed border-gray-400 my-1"></div>
        <div className="flex justify-between font-bold text-lg">
          <span>TOTAL:</span>
          <span>${parseFloat(transaction.total_amount).toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span>Payment:</span>
          <span>{transaction.payment_method.toUpperCase()}</span>
        </div>
      </div>

      <div className="border-t border-dashed border-gray-400 my-2"></div>

      {/* Footer */}
      <div className="text-center text-xs">
        <p>Thank you for shopping with us!</p>
        <p>Please keep this receipt for your records</p>
        <p className="mt-2">Return Policy: 30 days with receipt</p>
        <p>Visit us online: www.yourstore.com</p>
        <div className="mt-4">
          <p>---=== RECEIPT COPY ===---</p>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Print Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Receipt Preview</h3>
              <button
                onClick={() => setShowPreview(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div ref={printRef}>
              <Receipt />
            </div>

            <div className="flex space-x-2 mt-4">
              <button onClick={handlePrint} className="flex-1 btn-primary flex items-center justify-center">
                <Printer className="h-4 w-4 mr-2" />
                Print
              </button>
              <button
                onClick={() => setShowPreview(false)}
                className="flex-1 btn-secondary flex items-center justify-center"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex space-x-2">
        <button
          onClick={() => setShowPreview(true)}
          className="btn-secondary flex items-center"
        >
          <Eye className="h-4 w-4 mr-2" />
          Preview
        </button>
        <button
          onClick={handlePrint}
          className="btn-primary flex items-center"
        >
          <Printer className="h-4 w-4 mr-2" />
          Print Receipt
        </button>
      </div>

    </>
  )
}

export default ReceiptPrinter