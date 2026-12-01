import * as XLSX from 'xlsx';
import { EmployeeRecord } from '../types/hr';

const REQUIRED_COLUMNS = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Overtime',
  'Job_Satisfaction',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Attrition',
];

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeDateValue(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';
  if (typeof val === 'number' && val > 20000 && val < 80000) {
    // Excel serial date
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed) {
      const m = String(parsed.m).padStart(2, '0');
      const d = String(parsed.d).padStart(2, '0');
      return `${m}/${d}/${parsed.y}`;
    }
  }
  if (val instanceof Date && !isNaN(val.getTime())) {
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${m}/${d}/${val.getFullYear()}`;
  }
  return String(val).trim();
}

function toNum(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && !isNaN(val)) return val;
  const n = parseFloat(String(val ?? '').replace(/[^0-9.-]/g, ''));
  return isNaN(n) ? fallback : n;
}

function normalizeRow(raw: Record<string, unknown>): EmployeeRecord {
  const get = (key: string): unknown => {
    if (key in raw) return raw[key];
    const match = Object.keys(raw).find(
      (k) => k.trim().toLowerCase() === key.toLowerCase()
    );
    return match ? raw[match] : '';
  };

  const attritionRaw = String(get('Attrition') ?? '').trim().toLowerCase();
  const attrition: 'Yes' | 'No' =
    attritionRaw === 'yes' || attritionRaw === '1' || attritionRaw === 'true'
      ? 'Yes'
      : 'No';

  const overtimeRaw = String(get('Overtime') ?? '').trim().toLowerCase();
  const overtime =
    overtimeRaw === 'yes' || overtimeRaw === '1' || overtimeRaw === 'true'
      ? 'Yes'
      : 'No';

  return {
    Employee_ID: String(get('Employee_ID') ?? '').trim(),
    Department: String(get('Department') ?? 'Unknown').trim() || 'Unknown',
    Job_Level: String(get('Job_Level') ?? 'Unknown').trim() || 'Unknown',
    Location: String(get('Location') ?? 'Unknown').trim() || 'Unknown',
    Gender: String(get('Gender') ?? 'Unknown').trim() || 'Unknown',
    Age: toNum(get('Age'), 0),
    Tenure_Years: toNum(get('Tenure_Years'), 0),
    Annual_CTC_Lakh: toNum(get('Annual_CTC_Lakh'), 0),
    Work_Mode: String(get('Work_Mode') ?? 'Unknown').trim() || 'Unknown',
    Commute_Minutes: toNum(get('Commute_Minutes'), 0),
    Overtime: overtime,
    Job_Satisfaction: toNum(get('Job_Satisfaction'), 3),
    Work_Life_Balance: toNum(get('Work_Life_Balance'), 3),
    Manager_Rating: toNum(get('Manager_Rating'), 3),
    Performance_Rating: toNum(get('Performance_Rating'), 3),
    Years_Since_Promotion: toNum(get('Years_Since_Promotion'), 0),
    Training_Hours: toNum(get('Training_Hours'), 0),
    Attrition: attrition,
    Exit_Date: normalizeDateValue(get('Exit_Date')),
    Exit_Type: String(get('Exit_Type') ?? '').trim(),
    Exit_Reason: String(get('Exit_Reason') ?? '').trim(),
  };
}

function validateHeaders(headers: string[]): void {
  const lowerSet = new Set(headers.map((h) => h.trim().toLowerCase()));
  const missing = REQUIRED_COLUMNS.filter(
    (col) => !lowerSet.has(col.toLowerCase())
  );
  if (missing.length > 0) {
    throw new Error(
      `Uploaded file is missing required columns: ${missing.join(', ')}`
    );
  }
}

export function parseCsvText(text: string): EmployeeRecord[] {
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    throw new Error('CSV file must contain a header row and at least one data row.');
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.replace(/^\uFEFF/, '').trim());
  validateHeaders(headers);

  const records: EmployeeRecord[] = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = parseCsvLine(lines[i]);
    if (vals.every((v) => v === '')) continue;
    const raw: Record<string, unknown> = {};
    headers.forEach((h, idx) => {
      raw[h] = vals[idx] ?? '';
    });
    const rec = normalizeRow(raw);
    if (rec.Employee_ID) {
      records.push(rec);
    }
  }
  return records;
}

export async function parseUploadedFile(file: File): Promise<EmployeeRecord[]> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.csv')) {
    const text = await file.text();
    return parseCsvText(text);
  }

  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
    // Prefer the main data sheet (skip a Data_Dictionary sheet if present first)
    const sheetName =
      workbook.SheetNames.find(
        (s) => !s.toLowerCase().includes('dictionary') && !s.toLowerCase().includes('readme')
      ) || workbook.SheetNames[0];

    if (!sheetName) {
      throw new Error('No readable worksheet found in the uploaded Excel file.');
    }

    const sheet = workbook.Sheets[sheetName];
    const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: '',
    });

    if (jsonRows.length === 0) {
      throw new Error('The selected worksheet contains no employee rows.');
    }

    validateHeaders(Object.keys(jsonRows[0]));
    return jsonRows
      .map((row) => normalizeRow(row))
      .filter((r) => r.Employee_ID !== '');
  }

  throw new Error('Please upload a valid .xlsx, .xls, or .csv dataset file.');
}
