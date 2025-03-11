import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PermissionsManagerComponent } from './permissions-manager.component';

describe('PermissionsManagerComponent', () => {
  let component: PermissionsManagerComponent;
  let fixture: ComponentFixture<PermissionsManagerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PermissionsManagerComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PermissionsManagerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
