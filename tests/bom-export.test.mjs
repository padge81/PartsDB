import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { unzipSync, strFromU8 } from 'fflate';
import { prepareBomExport, fitBomPhoto, bomFilename, prepareBomPhoto } from '../lib/bom-export.ts';
import { createBomExcel } from '../lib/bom-excel.ts';
import { createBomPdf } from '../lib/bom-pdf.ts';

const row = { quantity: 7, description: '=SUM(A1:A9)', manufacturerPartNumber: '001234', supplier: 'Example supplier', supplierPartNumber: '000021', supplyType: 'Local', machines: 'Example maker / Example machine', notes: 'First line\nSecond line' };
const photo = { data: 'data:image/jpeg;base64,ZmljdGlvbmFs', width: 300, height: 1200 };

test('export freezes quantities and notes before awaiting photos, preserves order and reuses photos', async () => {
  let unblock; const gate = new Promise(resolve => { unblock = resolve; });
  const rows = [{ ...row, imagePath: 'one.webp' }, { ...row, quantity: 2 }, { ...row, quantity: 3, imagePath: 'one.webp' }];
  let downloads = 0;
  const pending = prepareBomExport(rows, async () => { downloads++; await gate; return photo; });
  rows[0].quantity = 100; rows[0].notes = 'Changed while waiting';
  unblock();
  const saved = await pending;
  assert.equal(downloads, 1); assert.deepEqual(saved.map(row => row.quantity), [7, 2, 3]);
  assert.equal(saved[0].notes, row.notes); assert.equal(saved[0].photo, photo); assert.equal(saved[1].photo, undefined);
});

test('missing or invalid photos fail export rather than quietly omitting them', async () => {
  await assert.rejects(prepareBomExport([{ ...row, imagePath: 'missing' }], async () => { throw Error('Missing photo'); }), /Missing photo/);
  await assert.rejects(prepareBomExport([{ ...row, imagePath: 'bad' }], async () => ({ ...photo, height: 0 })), /could not be prepared/);
});

test('exports reject empty carts and invalid quantities', async () => {
  await assert.rejects(prepareBomExport([], async () => photo), /Add parts/);
  for (const quantity of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) await assert.rejects(prepareBomExport([{ ...row, quantity }], async () => photo), /quantity/);
});

test('unusual image sizes fit the complete picture and filenames use the local calendar date', () => {
  assert.deepEqual(fitBomPhoto(photo, 100, 100), { width: 25, height: 100 });
  const wide = fitBomPhoto({ width: 1200, height: 100 }, 100, 100);
  assert.equal(wide.width, 100); assert.ok(Math.abs(wide.height - 100 / 12) < 0.0001);
  assert.equal(bomFilename('xlsx', new Date(2026, 11, 8, 0, 1)), 'PartsDB-BOM-2026-12-08.xlsx');
});

test('Excel reopens with numeric quantities, literal text, part-number zeros and multiline notes', async () => {
  const blob = await createBomExcel([{ ...row }, { ...row, quantity: 2 }], new Date('2026-12-08T12:00:00Z'));
  const book = new ExcelJS.Workbook(); await book.xlsx.load(await blob.arrayBuffer());
  const sheet = book.getWorksheet('BOM');
  assert.equal(sheet.getCell('B6').value, 7); assert.equal(sheet.getCell('C6').value, row.description);
  assert.equal(sheet.getCell('C6').type, ExcelJS.ValueType.String);
  assert.equal(sheet.getCell('D6').value, '001234'); assert.equal(sheet.getCell('F6').value, '000021');
  assert.equal(sheet.getCell('I6').value, row.notes); assert.equal(sheet.getCell('B7').value, 2);
  assert.equal(sheet.getCell('A6').value, 'No picture'); assert.equal(book.worksheets.length, 1);
  assert.equal(sheet.views[0].ySplit, 5); assert.equal(sheet.autoFilter, 'A5:J7');
});

test('Excel contains embedded media and navigable larger pictures, without remote photo links', async () => {
  const blob = await createBomExcel([{ ...row, photo }]);
  const book = new ExcelJS.Workbook(); await book.xlsx.load(await blob.arrayBuffer());
  assert.equal(book.media.length, 1);
  assert.equal(book.getWorksheet('BOM').getImages().length, 1);
  assert.equal(book.getWorksheet('Photos').getImages().length, 1);
  assert.equal(book.getWorksheet('BOM').getCell('J6').value.hyperlink, "#'Photos'!A2");
  assert.equal(book.getWorksheet('Photos').getCell('A3').value.hyperlink, "#'BOM'!C6");
  assert.equal(book.getWorksheet('Photos').getCell('A2').value, 'Part 1: ' + row.description);
  const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
  for (const path of ['xl/drawings/drawing1.xml', 'xl/drawings/drawing2.xml']) {
    const drawing = strFromU8(files[path]);
    assert.match(drawing, /<xdr:twoCellAnchor editAs="oneCell">/);
    assert.doesNotMatch(drawing, /<xdr:oneCellAnchor/);
  }
});

test('PDF keeps long notes on continuation pages without dropping the end of the text', () => {
  const notes = 'Long note repeated for pagination. '.repeat(250) + ' FINAL-NOTE-MARKER';
  const doc = createBomPdf([{ ...row, notes }, { ...row, description: 'LAST-PART-MARKER' }]);
  const pdf = doc.output();
  assert.ok(doc.getNumberOfPages() > 1);
  assert.match(pdf, /FINAL-NOTE-MARKER/); assert.match(pdf, /LAST-PART-MARKER/);
  assert.match(pdf, /continued/); assert.match(pdf, /001234/); assert.match(pdf, /000021/);
});

test('photo bitmap is released even when canvas processing fails', async t => {
  let closed = false;
  const oldBitmap = globalThis.createImageBitmap, oldDocument = globalThis.document;
  globalThis.createImageBitmap = async () => ({ width: 10, height: 10, close() { closed = true; } });
  globalThis.document = { createElement() { return { getContext() { return null; } }; } };
  t.after(() => { globalThis.createImageBitmap = oldBitmap; globalThis.document = oldDocument; });
  await assert.rejects(prepareBomPhoto(new Blob(['photo'])), /Could not prepare/);
  assert.equal(closed, true);
});
