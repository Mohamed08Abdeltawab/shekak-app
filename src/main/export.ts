import { BrowserWindow, dialog } from 'electron'
import fs from 'fs'
import { getCustomerById, getCustomerTransactions, Customer, Transaction } from './db'

/**
 * Format currency with Egyptian Pound symbol
 */
function formatCurrency(amount: number): string {
  const formatted = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
  return `${amount < 0 ? '-' : ''}${formatted} ج.م`
}

/**
 * Format date in friendly Arabic format
 */
function formatDate(dateStr: string): string {
  if (!dateStr) return '-'
  try {
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T00:00:00` : dateStr
    const d = new Date(normalized)
    if (isNaN(d.getTime())) return dateStr
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(d)
  } catch {
    return dateStr
  }
}

/**
 * Escape CSV field and handle special characters
 */
function escapeCsvCell(cell: unknown): string {
  if (cell === null || cell === undefined) return '""'
  const str = String(cell)
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return `"${str}"`
}

/**
 * Generate clean, modern, RTL printable HTML statement for a customer
 */
export function generateCustomerStatementHtml(
  customer: Customer,
  transactions: Transaction[]
): string {
  let totalDebts = 0
  let totalPayments = 0

  for (const tx of transactions) {
    if (tx.type === 'debt') {
      totalDebts += tx.amount
    } else {
      totalPayments += tx.amount
    }
  }

  const netBalance = totalDebts - totalPayments
  const hasDebt = netBalance > 0
  const isSettled = netBalance === 0

  const statementDate = new Intl.DateTimeFormat('ar-EG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date())

  const tableRows =
    transactions.length === 0
      ? `<tr><td colspan="6" style="text-align: center; padding: 24px; color: #64748b; font-size: 13px;">لا توجد معاملات مسجلة في كشف الحساب</td></tr>`
      : transactions
          .map((tx, idx) => {
            const isDebt = tx.type === 'debt'
            const badgeBg = isDebt ? '#ffe4e6' : '#dcfce7'
            const badgeColor = isDebt ? '#be123c' : '#15803d'
            const typeLabel = isDebt ? 'سحب بضاعة (دين)' : 'سداد دفعة'
            const amountColor = isDebt ? '#e11d48' : '#16a34a'
            const sign = isDebt ? '+' : '-'

            return `
            <tr>
              <td style="text-align: center; color: #64748b; font-size: 12px; font-family: monospace;">${idx + 1}</td>
              <td style="font-family: monospace; font-size: 12px; color: #334155;">${formatDate(tx.date)}</td>
              <td>
                <span style="display: inline-block; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; background-color: ${badgeBg}; color: ${badgeColor};">
                  ${typeLabel}
                </span>
              </td>
              <td style="font-weight: 600; color: #0f172a; font-size: 13px;">${tx.item_name || (isDebt ? 'سحب بضاعة' : 'سداد نقدي')}</td>
              <td style="font-family: monospace; font-weight: 800; font-size: 13px; color: ${amountColor}; text-align: left; direction: ltr;">
                ${sign}${formatCurrency(tx.amount)}
              </td>
              <td style="font-size: 12px; color: #64748b;">${tx.notes || '-'}</td>
            </tr>
          `
          })
          .join('')

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>كشف حساب - ${customer.name}</title>
  <style>
    @page {
      size: A4;
      margin: 15mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Tahoma, Arial, "Noto Sans Arabic", sans-serif;
      background-color: #ffffff;
      color: #0f172a;
      direction: rtl;
      text-align: right;
      padding: 10px;
      line-height: 1.5;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .header-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #0284c7;
      padding-bottom: 12px;
      margin-bottom: 20px;
    }
    .store-brand h1 {
      font-size: 22px;
      font-weight: 800;
      color: #0284c7;
      margin-bottom: 4px;
    }
    .store-brand p {
      font-size: 12px;
      color: #64748b;
    }
    .statement-meta {
      text-align: left;
      font-size: 12px;
      color: #475569;
    }
    .statement-title {
      font-size: 18px;
      font-weight: 800;
      color: #0f172a;
      margin-bottom: 4px;
    }
    .customer-info-box {
      background-color: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 14px 18px;
      margin-bottom: 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .customer-info-main h2 {
      font-size: 18px;
      font-weight: 800;
      color: #0f172a;
      margin-bottom: 4px;
    }
    .customer-info-details {
      font-size: 12px;
      color: #64748b;
      display: flex;
      gap: 20px;
    }
    .customer-info-details strong {
      color: #334155;
    }
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      margin-bottom: 24px;
    }
    .summary-card {
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px 14px;
      background-color: #ffffff;
      text-align: center;
    }
    .summary-card.balance-card {
      border-width: 2px;
      border-color: ${hasDebt ? '#f43f5e' : isSettled ? '#10b981' : '#3b82f6'};
      background-color: ${hasDebt ? '#fff1f2' : isSettled ? '#f0fdf4' : '#eff6ff'};
    }
    .summary-label {
      font-size: 11px;
      font-weight: 700;
      color: #64748b;
      margin-bottom: 4px;
      display: block;
    }
    .summary-value {
      font-size: 18px;
      font-weight: 900;
      font-family: monospace;
      color: #0f172a;
    }
    .table-container {
      margin-bottom: 28px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }
    th {
      background-color: #f1f5f9;
      color: #334155;
      font-weight: 800;
      padding: 9px 12px;
      border-bottom: 2px solid #cbd5e1;
      text-align: right;
    }
    td {
      padding: 9px 12px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: middle;
    }
    tr:nth-child(even) td {
      background-color: #f8fafc;
    }
    .footer-section {
      margin-top: 36px;
      padding-top: 18px;
      border-top: 1px dashed #cbd5e1;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .signature-box {
      width: 220px;
      text-align: center;
      font-size: 12px;
      color: #475569;
    }
    .signature-line {
      margin-top: 40px;
      border-bottom: 1px solid #94a3b8;
    }
    .system-footer {
      font-size: 10px;
      color: #94a3b8;
      text-align: center;
      margin-top: 30px;
    }
  </style>
</head>
<body>
  <!-- Header Bar -->
  <div class="header-bar">
    <div class="store-brand">
      <h1>دفتر الشكك</h1>
      <p>منظومة إدارة حسابات الآجل والديون التجارية</p>
    </div>
    <div class="statement-meta">
      <div class="statement-title">كشف حساب عميل</div>
      <div>تاريخ الاستخراج: <strong>${statementDate}</strong></div>
    </div>
  </div>

  <!-- Customer Card -->
  <div class="customer-info-box">
    <div class="customer-info-main">
      <h2>العميل: ${customer.name}</h2>
      <div class="customer-info-details">
        <div>رقم الحساب: <strong>#${customer.id}</strong></div>
        <div>الهاتف: <strong dir="ltr">${customer.phone || 'غير مسجل'}</strong></div>
        <div>تاريخ التسجيل: <strong>${formatDate(customer.created_at)}</strong></div>
      </div>
    </div>
    ${
      customer.notes
        ? `<div style="font-size: 11px; color: #475569; max-width: 280px; background: #fff; padding: 6px 10px; border-radius: 6px; border: 1px solid #e2e8f0;">
             <strong>ملاحظة:</strong> ${customer.notes}
           </div>`
        : ''
    }
  </div>

  <!-- Summary Cards -->
  <div class="summary-grid">
    <div class="summary-card">
      <span class="summary-label">إجمالي المسحوبات (الديون)</span>
      <span class="summary-value" style="color: #e11d48;">+${formatCurrency(totalDebts)}</span>
    </div>
    <div class="summary-card">
      <span class="summary-label">إجمالي المسدد (المدفوعات)</span>
      <span class="summary-value" style="color: #16a34a;">-${formatCurrency(totalPayments)}</span>
    </div>
    <div class="summary-card balance-card">
      <span class="summary-label">الرصيد النهائي المستحق</span>
      <span class="summary-value" style="color: ${hasDebt ? '#be123c' : isSettled ? '#15803d' : '#2563eb'};">
        ${formatCurrency(netBalance)}
      </span>
    </div>
  </div>

  <!-- Transactions Table -->
  <div class="table-container">
    <table>
      <thead>
        <tr>
          <th style="width: 5%; text-align: center;">م</th>
          <th style="width: 17%;">التاريخ</th>
          <th style="width: 18%;">نوع الحركة</th>
          <th style="width: 28%;">البيان / الصنف</th>
          <th style="width: 17%; text-align: left;">المبلغ</th>
          <th style="width: 15%;">ملاحظات</th>
        </tr>
      </thead>
      <tbody>
        ${tableRows}
      </tbody>
    </table>
  </div>

  <!-- Signatures Section -->
  <div class="footer-section">
    <div class="signature-box">
      <span>توقيع العميل المستلم:</span>
      <div class="signature-line"></div>
    </div>
    <div class="signature-box">
      <span>ختم وتوقيع المحل:</span>
      <div class="signature-line"></div>
    </div>
  </div>

  <div class="system-footer">
    تم استخراج هذا التقرير آلياً عبر تطبيق "دفتر الشكك" - يرجى مراجعة الحساب ومطابقته فور الاستلام.
  </div>
</body>
</html>`
}

/**
 * Export Customer Ledger to PDF file using Electron's native printToPDF
 */
export async function exportCustomerLedgerToPdf(
  mainWindow: BrowserWindow | null,
  customerId: number
): Promise<{ success: boolean; canceled?: boolean; filePath?: string; error?: string }> {
  try {
    const customer = getCustomerById(customerId)
    if (!customer) {
      return { success: false, error: 'العميل غير موجود' }
    }

    const transactions = getCustomerTransactions(customerId)
    const htmlContent = generateCustomerStatementHtml(customer, transactions)

    const todayStr = new Date().toISOString().split('T')[0]
    const cleanCustomerName = customer.name.replace(/[/\\?%*:|"<>]/g, '_')
    const defaultFileName = `كشف_حساب_${cleanCustomerName}_${todayStr}.pdf`

    const { canceled, filePath } = await dialog.showSaveDialog(
      mainWindow || BrowserWindow.getFocusedWindow()!,
      {
        title: 'حفظ كشف الحساب كملف PDF',
        defaultPath: defaultFileName,
        filters: [{ name: 'ملفات PDF (*.pdf)', extensions: ['pdf'] }]
      }
    )

    if (canceled || !filePath) {
      return { success: false, canceled: true }
    }

    // Render in an offscreen BrowserWindow to print cleanly to PDF
    const printWindow = new BrowserWindow({
      show: false,
      webPreferences: {
        sandbox: false
      }
    })

    await printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`)

    const pdfBuffer = await printWindow.webContents.printToPDF({
      printBackground: true,
      pageSize: 'A4',
      margins: {
        top: 0.4,
        bottom: 0.4,
        left: 0.4,
        right: 0.4
      }
    })

    printWindow.destroy()

    await fs.promises.writeFile(filePath, pdfBuffer)
    return { success: true, filePath }
  } catch (err) {
    console.error('Failed to export PDF:', err)
    return { success: false, error: (err as Error).message || 'حدث خطأ أثناء تصدير ملف PDF' }
  }
}

/**
 * Print Customer Ledger via OS Print Dialog
 */
export async function printCustomerLedger(
  mainWindow: BrowserWindow | null,
  customerId: number
): Promise<{ success: boolean; error?: string }> {
  try {
    const customer = getCustomerById(customerId)
    if (!customer) {
      return { success: false, error: 'العميل غير موجود' }
    }

    const transactions = getCustomerTransactions(customerId)
    const htmlContent = generateCustomerStatementHtml(customer, transactions)

    const printWindow = new BrowserWindow({
      show: false,
      parent: mainWindow || undefined,
      modal: true,
      webPreferences: {
        sandbox: false
      }
    })

    await printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`)

    return new Promise((resolve) => {
      printWindow.webContents.print(
        {
          silent: false,
          printBackground: true
        },
        (success, failureReason) => {
          printWindow.destroy()
          if (!success) {
            resolve({ success: false, error: failureReason })
          } else {
            resolve({ success: true })
          }
        }
      )
    })
  } catch (err) {
    console.error('Failed to print ledger:', err)
    return { success: false, error: (err as Error).message || 'حدث خطأ أثناء طباعة كشف الحساب' }
  }
}

/**
 * Export data to CSV with UTF-8 BOM (\uFEFF) for Microsoft Excel compatibility
 */
export async function exportDataToCsv(
  mainWindow: BrowserWindow | null,
  data:
    | {
        defaultFilename?: string
        headers: string[]
        rows: (string | number | null | undefined)[][]
      }
    | any,
  defaultFilename = 'export.csv'
): Promise<{ success: boolean; canceled?: boolean; filePath?: string; error?: string }> {
  try {
    let resolvedFilename = defaultFilename
    let csvString = ''

    if (
      data &&
      typeof data === 'object' &&
      Array.isArray(data.headers) &&
      Array.isArray(data.rows)
    ) {
      if (data.defaultFilename) {
        resolvedFilename = data.defaultFilename
      }
      const headerLine = data.headers.map(escapeCsvCell).join(',')
      const rowLines = data.rows.map((row: unknown[]) => row.map(escapeCsvCell).join(','))
      csvString = [headerLine, ...rowLines].join('\r\n')
    } else if (typeof data === 'string') {
      csvString = data
    } else if (Array.isArray(data) && data.length > 0 && typeof data[0] === 'object') {
      // Auto-extract keys from objects array
      const keys = Object.keys(data[0])
      const headerLine = keys.map(escapeCsvCell).join(',')
      const rowLines = data.map((item: Record<string, unknown>) =>
        keys.map((k) => escapeCsvCell(item[k])).join(',')
      )
      csvString = [headerLine, ...rowLines].join('\r\n')
    } else {
      throw new Error('صيغة البيانات المراد تصديرها غير صالحة')
    }

    const { canceled, filePath } = await dialog.showSaveDialog(
      mainWindow || BrowserWindow.getFocusedWindow()!,
      {
        title: 'تصدير البيانات إلى ملف CSV / Excel',
        defaultPath: resolvedFilename,
        filters: [{ name: 'ملفات CSV (*.csv)', extensions: ['csv'] }]
      }
    )

    if (canceled || !filePath) {
      return { success: false, canceled: true }
    }

    // Prepend UTF-8 BOM (\uFEFF) so Excel renders Arabic characters flawlessly
    const finalContent = '\uFEFF' + csvString

    await fs.promises.writeFile(filePath, finalContent, 'utf-8')
    return { success: true, filePath }
  } catch (err) {
    console.error('Failed to export CSV:', err)
    return { success: false, error: (err as Error).message || 'حدث خطأ أثناء تصدير ملف CSV' }
  }
}
