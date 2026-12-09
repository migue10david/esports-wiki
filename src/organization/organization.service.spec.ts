import { OrganizationService } from './organization.service';

const ORGANIZATION_ID = '00000000-0000-4000-8000-000000000001';
const REGION_ID = '00000000-0000-4000-8000-000000000002';
const ORGANIZATION_ROW = {
  id: ORGANIZATION_ID,
  slug: 'team-liquid',
  name: 'Team Liquid',
  logoUrl: null,
  regionId: REGION_ID,
  foundedDate: null,
  website: null,
  twitter: null,
  isActive: true,
  extraData: { source: 'test' },
  internalColumn: 'must not escape the response',
};
const ORGANIZATION_RESPONSE = {
  id: ORGANIZATION_ID,
  slug: 'team-liquid',
  name: 'Team Liquid',
  logoUrl: null,
  regionId: REGION_ID,
  regionName: 'Europe',
  foundedDate: null,
  website: null,
  twitter: null,
  isActive: true,
  extraData: { source: 'test' },
};

describe('OrganizationService', () => {
  let db: Record<string, jest.Mock>;
  let service: OrganizationService;

  beforeEach(() => {
    db = {
      insert: jest.fn(),
      select: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    service = new OrganizationService(db as never);
  });

  it('projects create results to the public response fields', async () => {
    const returning = jest.fn().mockResolvedValue([ORGANIZATION_ROW]);
    db.insert.mockReturnValue({
      values: jest.fn().mockReturnValue({ returning }),
    });
    mockFindOne(db, ORGANIZATION_ROW, 'Europe');

    await expect(
      service.create({
        slug: ORGANIZATION_ROW.slug,
        name: ORGANIZATION_ROW.name,
      }),
    ).resolves.toEqual(ORGANIZATION_RESPONSE);
  });

  it('returns a coded duplicate-slug conflict', async () => {
    const databaseError = Object.assign(new Error('duplicate'), {
      code: '23505',
    });
    db.insert.mockReturnValue({
      values: jest.fn().mockReturnValue({
        returning: jest.fn().mockRejectedValue(databaseError),
      }),
    });

    await expect(
      service.create({
        slug: ORGANIZATION_ROW.slug,
        name: ORGANIZATION_ROW.name,
      }),
    ).rejects.toMatchObject({
      response: {
        code: 'ORGANIZATION_ALREADY_EXISTS',
        message: 'An organization with this slug already exists',
      },
    });
  });

  it('keeps list filters, pagination, regionName, and response projection', async () => {
    const rowsQuery = {
      from: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      offset: jest
        .fn()
        .mockResolvedValue([
          { organization: ORGANIZATION_ROW, regionName: 'Europe' },
        ]),
    };
    const countQuery = {
      from: jest.fn().mockReturnThis(),
      where: jest.fn().mockResolvedValue([{ count: '1' }]),
    };
    db.select.mockReturnValueOnce(rowsQuery).mockReturnValueOnce(countQuery);

    await expect(
      service.findAll({
        page: 2,
        limit: 5,
        search: 'Liquid',
        regionId: REGION_ID,
        isActive: true,
      }),
    ).resolves.toEqual({
      data: [ORGANIZATION_RESPONSE],
      meta: { page: 2, limit: 5, total: 1, totalPages: 1 },
    });
    expect(rowsQuery.limit).toHaveBeenCalledWith(5);
    expect(rowsQuery.offset).toHaveBeenCalledWith(5);
  });

  it('returns a coded not-found error', async () => {
    mockFindOne(db, undefined, undefined);

    await expect(service.findOne(ORGANIZATION_ID)).rejects.toMatchObject({
      response: {
        code: 'ORGANIZATION_NOT_FOUND',
        message: 'Organization not found',
      },
    });
  });

  it('rejects empty updates before querying the database', async () => {
    await expect(service.update(ORGANIZATION_ID, {})).rejects.toMatchObject({
      response: {
        code: 'ORGANIZATION_UPDATE_EMPTY',
        message: 'At least one organization field must be provided',
      },
    });
    expect(db.update).not.toHaveBeenCalled();
  });

  it('deactivates without physically deleting the organization', async () => {
    const returning = jest
      .fn()
      .mockResolvedValue([{ ...ORGANIZATION_ROW, isActive: false }]);
    db.update.mockReturnValue({
      set: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnValue({ returning }),
      }),
    });
    mockFindOne(db, { ...ORGANIZATION_ROW, isActive: false }, 'Europe');

    await expect(service.remove(ORGANIZATION_ID)).resolves.toEqual({
      ...ORGANIZATION_RESPONSE,
      isActive: false,
    });
    expect(db.delete).not.toHaveBeenCalled();
  });
});

function mockFindOne(
  db: Record<string, jest.Mock>,
  row: typeof ORGANIZATION_ROW | undefined,
  regionName: string | undefined,
) {
  db.select.mockReturnValue({
    from: jest.fn().mockReturnValue({
      leftJoin: jest.fn().mockReturnValue({
        where: jest.fn().mockResolvedValue(
          row
            ? [
                {
                  organization: row,
                  region: regionName ? { name: regionName } : null,
                },
              ]
            : [],
        ),
      }),
    }),
  });
}
