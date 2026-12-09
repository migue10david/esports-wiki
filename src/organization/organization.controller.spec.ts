import { MODULE_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { AuthModule } from '../auth/auth.module';
import { ROLES_KEY } from '../auth/decorators/roles.decorator';
import { OrganizationController } from './organization.controller';
import { OrganizationModule } from './organization.module';
import { OrganizationService } from './organization.service';

describe('OrganizationController access policy', () => {
  const reflector = new Reflector();

  it('imports AuthModule for guard dependency resolution', () => {
    const imports = Reflect.getMetadata(
      MODULE_METADATA.IMPORTS,
      OrganizationModule,
    ) as unknown[] | undefined;

    expect(imports).toContain(AuthModule);
  });

  it.each([
    ['create', ['ADMIN', 'EDITOR']],
    ['update', ['ADMIN', 'EDITOR']],
    ['remove', ['ADMIN']],
  ])('assigns the Region role policy to %s', (method, roles) => {
    const handler = OrganizationController.prototype[method as 'create'];

    expect(reflector.get(ROLES_KEY, handler)).toEqual(roles);
  });

  it('does not assign roles to reads', () => {
    expect(
      reflector.get(ROLES_KEY, OrganizationController.prototype.findAll),
    ).toBeUndefined();
    expect(
      reflector.get(ROLES_KEY, OrganizationController.prototype.findOne),
    ).toBeUndefined();
  });

  it('wraps single-resource responses in the standard data envelope', async () => {
    const organization = { id: 'organization-id' };
    const service = {
      create: jest.fn().mockResolvedValue(organization),
      findOne: jest.fn().mockResolvedValue(organization),
      update: jest.fn().mockResolvedValue(organization),
      remove: jest.fn().mockResolvedValue(organization),
    } as unknown as OrganizationService;
    const controller = new OrganizationController(service);

    await expect(controller.create({} as never)).resolves.toEqual({
      data: organization,
    });
    await expect(controller.findOne('id')).resolves.toEqual({
      data: organization,
    });
    await expect(controller.update('id', {} as never)).resolves.toEqual({
      data: organization,
    });
    await expect(controller.remove('id')).resolves.toEqual({
      data: organization,
    });
  });
});
