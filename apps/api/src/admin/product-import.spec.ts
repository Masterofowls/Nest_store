import { CsvFormatError } from './csv';
import {
  checkProductColumns,
  inferSpecType,
  matchName,
  parseProductRow,
  parseSpecColumns,
  type ProductImportRow,
} from './product-import';

const base = {
  name: 'Desk',
  price: '10.00',
  stockQuantity: '2',
  category: 'Furniture',
};

describe('checkProductColumns', () => {
  const admin = { role: 'admin' as const, hasDefaultSeller: true };

  it('rejects an ID and a name column for the same reference', () => {
    expect(() =>
      checkProductColumns(['name', 'categoryId', 'category'], admin),
    ).toThrow('Use either categoryId or category, not both');
    expect(() =>
      checkProductColumns(['name', 'category', 'brandId', 'brand'], admin),
    ).toThrow(CsvFormatError);
  });

  it('requires a category column', () => {
    expect(() => checkProductColumns(['name', 'price'], admin)).toThrow(
      'Missing CSV columns: categoryId or category',
    );
  });

  it('requires a seller source for admin imports only', () => {
    const columns = ['name', 'category'];
    expect(() =>
      checkProductColumns(columns, { role: 'admin', hasDefaultSeller: false }),
    ).toThrow(/Choose a seller/);
    expect(() =>
      checkProductColumns([...columns, 'seller'], {
        role: 'admin',
        hasDefaultSeller: false,
      }),
    ).not.toThrow();
    expect(() =>
      checkProductColumns(columns, { role: 'seller', hasDefaultSeller: true }),
    ).not.toThrow();
  });
});

describe('parseProductRow', () => {
  it('reads names, optional fields and image columns in order', () => {
    const result = parseProductRow(
      {
        ...base,
        brand: 'Oakline',
        deliveryDays: '4',
        badge: 'low_price',
        discountPercent: '',
        image1: 'https://img.example.test/a.jpg',
        image2: '',
        image3: 'http://img.example.test/c.png',
      },
      2,
    );
    expect(result).toEqual({
      value: expect.objectContaining({
        row: 2,
        stockQuantity: 2,
        deliveryDays: 4,
        badge: 'low_price',
        discountPercent: undefined,
        category: { name: 'Furniture' },
        brand: { name: 'Oakline' },
        seller: null,
        imageUrls: [
          'https://img.example.test/a.jpg',
          'http://img.example.test/c.png',
        ],
      }) as unknown,
    });
  });

  it.each([
    ['javascript:alert(1)', 'scheme'],
    ['https://user:secret@img.example.test/a.jpg', 'credentials'],
    ['not a url', 'text'],
  ])('rejects image link %s (%s)', (url) => {
    expect(parseProductRow({ ...base, image1: url }, 3)).toEqual({
      error: expect.stringContaining('imageUrls.0') as unknown,
    });
  });

  it('rejects repeated image links and unknown badges', () => {
    const url = 'https://img.example.test/a.jpg';
    expect(parseProductRow({ ...base, image1: url, image2: url }, 2)).toEqual({
      error: 'images: the same URL appears more than once',
    });
    expect(parseProductRow({ ...base, badge: 'hot' }, 2)).toEqual({
      error: expect.stringContaining('badge') as unknown,
    });
  });

  it('requires a category value', () => {
    expect(parseProductRow({ ...base, category: '' }, 2)).toEqual({
      error: 'category: required',
    });
  });
});

describe('matchName', () => {
  const items = [
    { id: '1', name: 'Phones' },
    { id: '2', name: 'Audio' },
    { id: '3', name: 'AUDIO' },
  ];

  it('prefers the exact spelling, then a single case-insensitive match', () => {
    expect(matchName('AUDIO', items)).toEqual({
      status: 'found',
      item: items[2],
    });
    expect(matchName('phones', items)).toEqual({
      status: 'found',
      item: items[0],
    });
  });

  it('reports missing and ambiguous names', () => {
    expect(matchName('Watches', items)).toEqual({ status: 'missing' });
    expect(matchName('audio', items)).toEqual({ status: 'ambiguous' });
  });
});

describe('spec columns', () => {
  it('reads names, units, slugs and order from spec headers', () => {
    expect(
      parseSpecColumns([
        'name',
        'spec:Storage (GB)',
        'spec: Water resistance ',
      ]),
    ).toEqual([
      {
        column: 'spec:Storage (GB)',
        name: 'Storage',
        unit: 'GB',
        slug: 'storage',
        sortOrder: 0,
      },
      {
        column: 'spec: Water resistance ',
        name: 'Water resistance',
        unit: null,
        slug: 'water-resistance',
        sortOrder: 10,
      },
    ]);
  });

  it.each([
    [['spec:'], /use a name/],
    [['spec:!!!'], /use a name/],
    [['spec:Size ( )'], /use a name|unit/],
    [['spec:RAM', 'spec:ram'], /same attribute/],
    [Array.from({ length: 41 }, (_, index) => `spec:S${index}`), /limit is 40/],
  ])('rejects invalid spec headers %#', (columns, message) => {
    expect(() => parseSpecColumns(columns)).toThrow(CsvFormatError);
    expect(() => parseSpecColumns(columns)).toThrow(message);
  });

  it('collects filled spec cells and limits their length', () => {
    const specs = parseSpecColumns(['spec:Storage (GB)', 'spec:Chip']);
    const parsed = parseProductRow(
      { ...base, 'spec:Storage (GB)': '256', 'spec:Chip': '' },
      2,
      specs,
    );
    expect(parsed).toEqual({
      value: expect.objectContaining({
        specs: [{ slug: 'storage', column: 'spec:Storage (GB)', value: '256' }],
      }) as unknown,
    });
    expect(
      parseProductRow({ ...base, 'spec:Chip': 'x'.repeat(201) }, 3, specs),
    ).toEqual({ error: 'spec:Chip: at most 200 characters' });
  });

  it('infers number attributes only when every filled value is numeric', () => {
    const [spec] = parseSpecColumns(['spec:Storage']);
    const row = (value: string) =>
      ({
        specs: [{ slug: 'storage', column: 'spec:Storage', value }],
      }) as unknown as ProductImportRow;
    expect(inferSpecType(spec, [row('256'), row('-1.5')])).toBe('number');
    expect(inferSpecType(spec, [row('256'), row('1 TB')])).toBe('text');
    expect(inferSpecType(spec, [])).toBe('text');
  });
});
