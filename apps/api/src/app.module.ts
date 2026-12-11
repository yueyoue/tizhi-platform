import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';

import { HttpExceptionFilter } from './common/http-exception.filter';
import { JsonLogger } from './common/json-logger';
import { AccountModule } from './modules/account/account.module';
import { AdminModule } from './modules/admin/admin.module';
import { AfterSaleModule } from './modules/after-sale/after-sale.module';
import { AdviceModule } from './modules/advice/advice.module';
import { AssessmentModule } from './modules/assessment/assessment.module';
import { AuthModule } from './modules/auth/auth.module';
import { CapabilitiesModule } from './modules/capabilities/capabilities.module';
import { CartModule } from './modules/cart/cart.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { ComplianceModule } from './modules/compliance/compliance.module';
import { ConsentModule } from './modules/consent/consent.module';
import { ContentModule } from './modules/content/content.module';
import { HealthModule } from './modules/health/health.module';
import { InvoiceModule } from './modules/invoice/invoice.module';
import { MetricsModule } from './modules/metrics/metrics.module';
import { ObservabilityCoreModule } from './modules/observability/observability-core.module';
import { ObservabilityModule } from './modules/observability/observability.module';
import { OrderModule } from './modules/order/order.module';
import { PaymentModule } from './modules/payment/payment.module';
import { PrivacyModule } from './modules/privacy/privacy.module';
import { ProductModule } from './modules/product/product.module';
import { QualificationsModule } from './modules/qualifications/qualifications.module';
import { ReportModule } from './modules/report/report.module';
import { ReviewModule } from './modules/review/review.module';
import { ScaleModule } from './modules/scale/scale.module';
import { ShipmentModule } from './modules/shipment/shipment.module';
import { StorefrontModule } from './modules/storefront/storefront.module';
import { SupplyModule } from './modules/supply/supply.module';

@Module({
  imports: [
    HealthModule,
    CapabilitiesModule,
    AuthModule,
    ConsentModule,
    ContentModule,
    AccountModule,
    AdminModule,
    ScaleModule,
    AssessmentModule,
    AfterSaleModule,
    AdviceModule,
    ReportModule,
    ComplianceModule,
    CatalogModule,
    CartModule,
    OrderModule,
    InvoiceModule,
    MetricsModule,
    ObservabilityCoreModule,
    ObservabilityModule,
    PaymentModule,
    PrivacyModule,
    ProductModule,
    QualificationsModule,
    ShipmentModule,
    StorefrontModule,
    ReviewModule,
    SupplyModule,
  ],
  providers: [JsonLogger, { provide: APP_FILTER, useClass: HttpExceptionFilter }],
})
export class AppModule {}
