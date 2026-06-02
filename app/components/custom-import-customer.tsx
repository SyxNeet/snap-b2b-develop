import { useSubmit } from "@remix-run/react";
import { useState } from "react";
import * as XLSX from "xlsx";

const CustomImportCustomer = () => {
  const submit = useSubmit();
  const [rows, setRows] = useState<any[]>([]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const data = new Uint8Array(evt.target?.result as ArrayBuffer);
      const workbook = XLSX.read(data, { type: "array" });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(sheet, {
        header: [
          "firstName",
          "lastName",
          "email",
          "phone",
          "companyName",
          "address",
          "city",
          "district",
          "taxOffice",
          "taxNumber",
        ],
        range: 1,
      });
      setRows(jsonData as any[]);
    };
    reader.readAsArrayBuffer(file);
  };

  const handleSave = () => {
    submit(
      { action: "custom-import-customer", data: rows },
      { method: "post", encType: "application/json" },
    );
  };

  return (
    <div className="p-4">
      <h1 className="text-xl font-bold mb-4">Import Excel (Client-side)</h1>

      <input type="file" accept=".xlsx,.xls" onChange={handleFileUpload} />

      {rows.length > 0 && (
        <>
          <table className="border mt-4">
            <thead>
              <tr>
                {Object.keys(rows[0]).map((key) => (
                  <th key={key} className="border px-2 py-1">
                    {key}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>
                  {Object.values(row).map((val, j) => (
                    <td key={j} className="border px-2 py-1">
                      {String(val)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>

          <button
            onClick={handleSave}
            className="mt-4 px-4 py-2 bg-green-500 text-white rounded"
          >
            Lưu vào DB
          </button>
        </>
      )}
    </div>
  );
};

export default CustomImportCustomer;
