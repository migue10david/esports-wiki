import { MODULE_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { AuthModule } from '../auth/auth.module';
import { ROLES_KEY } from '../auth/decorators/roles.decorator';
import { OrganizationController } from './organization.controller';
import { OrganizationModule } from './organization.module';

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
});
