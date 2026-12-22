'use client';

import React, { useState, useEffect, useTransition } from 'react';
import type { SystemParameters, FareCategory, AuditLog, UserRole } from '@/types/database';
import type { ScenarioConfig } from '@/types/scenario';
import { updateSystemParameter } from '@/actions/parameters';
import { logoutUser, getAuthEnvironmentInfo } from '@/actions/auth';
import { getSharedScenarios, saveSharedScenario, deleteSharedScenario } from '@/actions/scenarios';
import { OFFICIAL_SCENARIOS } from '@/data/officialScenarios';
import { createClient } from '@/lib/supabase/client';
import { logError } from '@/lib/logger';
import { calculateTariffSystem } from '@/lib/engine/calculator';
import { calculateFuelCost } from '@/lib/engine/modules/fuel-cost';
import { exportDynamicExcelWorkbook } from '@/lib/export/excel-generator';
import {
  FIXED_COST_SUBCONCEPTS,
  computeOtherFixedMonthly,
  getDataSourceDisplay,
  isFixedCostSubconceptKey,
  normalizeSystemParameters,
} from '@/lib/parameters/fixed-costs';
import { PARAMETER_RANGES, type UpdateParameterInput } from '@/lib/validations/parameters';
import AuthModal from '@/components/AuthModal';
import AdminUsersPanel from '@/components/AdminUsersPanel';
import LandingPage from '@/components/LandingPage';
import ScenarioManagerModal from '@/components/ScenarioManagerModal';
import ImportExcelModal from '@/components/ImportExcelModal';
import SheetMantenimientoNissan from '@/components/excel-sheets/SheetMantenimientoNissan';
import SheetSupuestosParametros from '@/components/excel-sheets/SheetSupuestosParametros';
import SheetCostosOperacionCov from '@/components/excel-sheets/SheetCostosOperacionCov';
import SheetEconomiaPropietario from '@/components/excel-sheets/SheetEconomiaPropietario';
import SheetTarifasCategoria from '@/components/excel-sheets/SheetTarifasCategoria';
import SheetRentabilidadRutas from '@/components/excel-sheets/SheetRentabilidadRutas';
import SheetBitacoraAuditoria from '@/components/excel-sheets/SheetBitacoraAuditoria';
import AiAssistantWidget from '@/components/AiAssistantWidget';
import ExecutivePriceReportModal, {
  buildExecutivePriceReport,
  type PriceChangeExecutiveReport,
} from '@/components/ExecutivePriceReportModal';

import { VehicleTypeWithRelations, MaintenanceTemplate, FuelCode } from '@/types/database';

interface DashboardViewProps {
  initialParameters: SystemParameters;
  initialFares: FareCategory[];
  initialLogs: AuditLog[];
  initialScenarios?: ScenarioConfig[];
  initialVehicleTypes?: VehicleTypeWithRelations[];
  initialMaintenanceTemplates?: MaintenanceTemplate[];
  currentRole: UserRole;
  currentUserEmail: string;
  isAuthenticated?: boolean;
}

type EditableParameterField = UpdateParameterInput['field'];
type TabType = 'resumen' | 'cov' | 'propietario' | 'mantenimiento' | 'parametros' | 'tarifas' | 'rutas' | 'auditoria';

const defaultScenarios: ScenarioConfig[] = OFFICIAL_SCENARIOS;

export default function DashboardView({
  initialParameters,
  initialFares,
  initialLogs,
  initialScenarios,
  initialVehicleTypes = [],
  initialMaintenanceTemplates = [],
  currentRole = 'observador_publico',
  currentUserEmail = 'observador@publico.local',
  isAuthenticated = false,
}: DashboardViewProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [viewMode, setViewMode] = useState<'landing' | 'dashboard'>(isAuthenticated ? 'dashboard' : 'landing');
  const [activeTab, setActiveTab] = useState<TabType>('resumen');
  
  // Parámetros, Tarifas y Bitácora
  const [params, setParams] = useState<SystemParameters>(() =>
    normalizeSystemParameters(initialParameters)
  );
  const [fares, setFares] = useState<FareCategory[]>(initialFares);
  const [logs, setLogs] = useState<AuditLog[]>(initialLogs);
  
  // Escenarios Dinámicos
  const [scenarios, setScenarios] = useState<ScenarioConfig[]>(
    initialScenarios && initialScenarios.length > 0 ? initialScenarios : defaultScenarios
  );
  const [activeScenarioId, setActiveScenarioId] = useState<string>('social2');
  const [isScenarioModalOpen, setIsScenarioModalOpen] = useState(false);
  const [isPriceReportOpen, setIsPriceReportOpen] = useState(false);
  const [customPriceReport, setCustomPriceReport] = useState<PriceChangeExecutiveReport | null>(null);

  // Estado de Usuario y Sesión
  const [activeRole, setActiveRole] = useState<UserRole>(currentRole);
  const [userEmail, setUserEmail] = useState<string>(currentUserEmail);
  const [userOrg, setUserOrg] = useState<string>(
    currentUserEmail === 'ecotraffic.bo@gmail.com' ? 'Ecotraffic Consultoría' : 'GAM Sucre'
  );
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [realtimeStatus, setRealtimeStatus] = useState<'connecting' | 'connected' | 'local' | 'offline'>('connecting');
  const [, startTransition] = useTransition();
  
  const [activeVehicleId, setActiveVehicleId] = useState<string>('');
  const [activeFuelType, setActiveFuelType] = useState<{code: FuelCode, name: string, unit: string}>({ code: 'diesel', name: 'Diésel', unit: 'litro' });
  
  // Modal de edición de parámetros e importación masiva
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editField, setEditField] = useState<EditableParameterField>('fuel_price_bs_l');
  const [editValue, setEditValue] = useState<number>(params.fuel_price_bs_l);
  const [editSourceName, setEditSourceName] = useState<string>('');
  const [editSourceDate, setEditSourceDate] = useState<string>('');
  const [editSourceResponsible, setEditSourceResponsible] = useState<string>('');
  const [justification, setJustification] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const isSuperAdmin = activeRole === 'superadmin';
  const canEdit = isSuperAdmin || activeRole === 'admin_municipal' || activeRole === 'consultor_ecotraffic';

  const [activeTenantId, setActiveTenantId] = useState<string>('tenant-gams-sucre');

  useEffect(() => {
    setIsMounted(true);
    // Limpiar cachés legadas de escenarios/bitácora para que la fuente única sea el servidor/DB
    try {
      localStorage.removeItem('simpro_scenarios');
      localStorage.removeItem('simpro_logs');
    } catch (err) {
      logError('dashboard:cacheCleanup', err);
    }
  }, []);

  // Suscripción en Tiempo Real con Supabase WebSockets (deshabilitada en Modo Local GAMS)
  useEffect(() => {
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    getAuthEnvironmentInfo()
      .then((info) => {
        if (cancelled) return;
        if (info.offlineMode) {
          setRealtimeStatus('local');
          return;
        }
        try {
          const supabase = createClient();
          const channel = supabase
            .channel(`negotiation-live-${params.session_id}`)
            .on(
              'postgres_changes',
              {
                event: 'UPDATE',
                schema: 'public',
                table: 'system_parameters',
                filter: `session_id=eq.${params.session_id}`,
              },
              (payload) => {
                if (payload.new) {
                  startTransition(() => {
                    setParams((prev) => ({ ...prev, ...(payload.new as Partial<SystemParameters>) }));
                  });
                }
              }
            )
            .on(
              'postgres_changes',
              {
                event: 'UPDATE',
                schema: 'public',
                table: 'fare_categories',
                filter: `session_id=eq.${params.session_id}`,
              },
              (payload) => {
                if (payload.new) {
                  const updated = payload.new as FareCategory;
                  startTransition(() => {
                    setFares((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
                  });
                }
              }
            )
            .on(
              'postgres_changes',
              {
                event: 'INSERT',
                schema: 'public',
                table: 'audit_logs',
                filter: `session_id=eq.${params.session_id}`,
              },
              (payload) => {
                if (payload.new) {
                  const newLog = payload.new as AuditLog;
                  startTransition(() => {
                    setLogs((prev) => {
                      if (prev.some((l) => l.id === newLog.id)) return prev;
                      return [newLog, ...prev];
                    });
                  });
                }
              }
            )
            .subscribe((status) => {
              if (status === 'SUBSCRIBED') {
                setRealtimeStatus('connected');
              } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
                setRealtimeStatus('offline');
              }
            });

          cleanup = () => {
            supabase.removeChannel(channel);
          };
        } catch (err) {
          logError('dashboard:realtimeSubscribe', err);
          setRealtimeStatus('offline');
        }
      })
      .catch((err) => {
        logError('dashboard:envCheck', err);
        if (!cancelled) setRealtimeStatus('offline');
      });

    return () => {
      cancelled = true;
      if (cleanup) cleanup();
    };
  }, [params.session_id]);

  // Formateador seguro contra errores de hidratación SSR
  const fmt = (num: number, decimals: number = 0) => {
    if (!isMounted) return num.toFixed(decimals);
    return num.toLocaleString('es-BO', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  };

  // Escenario Activo
  const activeScenario = scenarios.find(s => s.id === activeScenarioId) || scenarios[0];

  // =========================================================================
  // MOTOR TARIFARIO UNIVERSAL (MEMOIZADO PARA ALTA PERFORMANCE)
  // =========================================================================
  const {
    engineFareCategories,
    engineOutput,
    days,
    turns,
    fleet,
    kmDay,
    demandDay,
    dieselPrice,
    unitKm,
    unitPax,
    ipk,
    fuelCost,
    maintVar,
    maintFixed,
    laborCost,
    otherFixed,
    opex,
    depreciation,
    allowedReturn,
    regulatoryCost,
    technicalWeighted,
    currentWeighted,
    technicalAdultFare,
    activeWeightedFare,
    activeAdultFare,
    monthlyRevenue,
    freeCash,
    economicProfit,
    householdIncome,
    calculatedRoutes,
    deficitRoutesCount,
    weightedCycleKm,
    minRouteFuel,
    maxRouteFuel
  } = React.useMemo(() => {
    // 32 Rutas del sistema (estático)
    const _routesList = [
      { id: '1', unionName: "San Cristóbal", lineName: "Línea 12 amarillo", cycleDistanceKm: 15.49, assignedFleet: 30.49 },
      { id: '2', unionName: "San Cristóbal", lineName: "Línea 12 Rosado", cycleDistanceKm: 29.24, assignedFleet: 25.97 },
      { id: '3', unionName: "San Cristóbal", lineName: "Línea 1", cycleDistanceKm: 30.62, assignedFleet: 31.62 },
      { id: '4', unionName: "San Cristóbal", lineName: "Línea 2", cycleDistanceKm: 32.90, assignedFleet: 31.62 },
      { id: '5', unionName: "San Cristóbal", lineName: "Línea 3", cycleDistanceKm: 28.30, assignedFleet: 32.75 },
      { id: '6', unionName: "San Cristóbal", lineName: "Línea 4", cycleDistanceKm: 29.76, assignedFleet: 31.62 },
      { id: '7', unionName: "San Cristóbal", lineName: "Línea 5", cycleDistanceKm: 25.92, assignedFleet: 32.75 },
      { id: '8', unionName: "San Cristóbal", lineName: "Línea 6", cycleDistanceKm: 26.38, assignedFleet: 31.62 },
      { id: '9', unionName: "San Cristóbal", lineName: "Línea 7", cycleDistanceKm: 24.50, assignedFleet: 31.62 },
      { id: '10', unionName: "San Cristóbal", lineName: "Línea 8", cycleDistanceKm: 25.83, assignedFleet: 32.75 },
      { id: '11', unionName: "San Cristóbal", lineName: "Línea 10", cycleDistanceKm: 35.53, assignedFleet: 30.49 },
      { id: '12', unionName: "San Cristóbal", lineName: "Línea 11", cycleDistanceKm: 22.96, assignedFleet: 29.36 },
      { id: '13', unionName: "San Cristóbal", lineName: "Línea 14 (Tramo A)", cycleDistanceKm: 24.21, assignedFleet: 30.49 },
      { id: '14', unionName: "San Cristóbal", lineName: "Línea 25", cycleDistanceKm: 34.57, assignedFleet: 30.49 },
      { id: '15', unionName: "San Cristóbal", lineName: "Línea 33", cycleDistanceKm: 30.10, assignedFleet: 30.49 },
      { id: '16', unionName: "San Cristóbal", lineName: "Línea 77", cycleDistanceKm: 21.02, assignedFleet: 30.49 },
      { id: '17', unionName: "San Cristóbal", lineName: "Línea 125", cycleDistanceKm: 34.86, assignedFleet: 30.49 },
      { id: '18', unionName: "San Cristóbal", lineName: "Línea 01", cycleDistanceKm: 31.44, assignedFleet: 30.49 },
      { id: '19', unionName: "San Cristóbal", lineName: "Línea 14 (Tramo B)", cycleDistanceKm: 24.38, assignedFleet: 30.49 },
      { id: '20', unionName: "Sindicato Sucre", lineName: "Línea K 50", cycleDistanceKm: 28.00, assignedFleet: 31.62 },
      { id: '21', unionName: "Sindicato Sucre", lineName: "Línea 20", cycleDistanceKm: 36.00, assignedFleet: 30.49 },
      { id: '22', unionName: "Sindicato Sucre", lineName: "Línea B (Amarillo) 21", cycleDistanceKm: 31.00, assignedFleet: 30.49 },
      { id: '23', unionName: "Sindicato Sucre", lineName: "Línea FX 80", cycleDistanceKm: 34.00, assignedFleet: 30.49 },
      { id: '24', unionName: "Sindicato Sucre", lineName: "Línea FX 15", cycleDistanceKm: 30.00, assignedFleet: 31.62 },
      { id: '25', unionName: "Sindicato Sucre", lineName: "Línea Q Rosada", cycleDistanceKm: 28.00, assignedFleet: 30.49 },
      { id: '26', unionName: "Sindicato Sucre", lineName: "Línea Q Amarillo 55", cycleDistanceKm: 32.00, assignedFleet: 30.49 },
      { id: '27', unionName: "Sindicato Sucre", lineName: "Línea A 30", cycleDistanceKm: 22.00, assignedFleet: 30.49 },
      { id: '28', unionName: "Sindicato Sucre", lineName: "Línea G 60", cycleDistanceKm: 29.00, assignedFleet: 31.62 },
      { id: '29', unionName: "Sindicato Sucre", lineName: "Línea C 70", cycleDistanceKm: 20.00, assignedFleet: 30.49 },
      { id: '30', unionName: "Sindicato Sucre", lineName: "Línea L 18", cycleDistanceKm: 20.00, assignedFleet: 30.49 },
      { id: '31', unionName: "Sindicato Sucre", lineName: "Línea B Verde 101", cycleDistanceKm: 23.00, assignedFleet: 31.62 },
      { id: '32', unionName: "Sindicato Sucre", lineName: "Línea D 87", cycleDistanceKm: 26.00, assignedFleet: 30.49 }
    ];

    const isTechnicalScenario = activeScenarioId === 'technical';
    const _engineFareCategories = fares.map(f => {
      let activeCategoryFare = f.fare_social_2_bs;
      if (isTechnicalScenario) activeCategoryFare = f.fare_technical_bs;
      else if (activeScenario.socialFares) {
        if (f.name.includes('Adultos mayores')) activeCategoryFare = activeScenario.socialFares.adultosMayores;
        else if (f.name.includes('Universitarios')) activeCategoryFare = activeScenario.socialFares.universitarios;
        else if (f.name.includes('Colegiales')) activeCategoryFare = activeScenario.socialFares.colegiales;
        else if (f.name.includes('Escolares')) activeCategoryFare = activeScenario.socialFares.escolares;
        else if (f.name.includes('Discapacidad')) activeCategoryFare = 0;
        else activeCategoryFare = activeScenario.adultFare;
      } else if (activeScenarioId === 'social1') activeCategoryFare = f.fare_social_1_bs;
      else if (activeScenarioId === 'social2') activeCategoryFare = f.fare_social_2_bs;
      else if (activeScenarioId === 'current' || activeScenarioId === 'stress') activeCategoryFare = f.fare_current_bs;

      return {
        name: f.name,
        demandShare: f.demand_share,
        dailyTrips: f.daily_trips || 0,
        fareCurrentBs: f.fare_current_bs,
        fareSocialBs: activeCategoryFare,
      };
    });

    const _engineOutput = calculateTariffSystem({
      fleetActive: params.fleet_active,
      kmNetworkDay: params.km_network_day,
      demandNetworkDay: params.demand_network_day,
      operatingDaysMonth: params.operating_days_month,
      turnsDay: params.turns_day,
      fuelType: activeFuelType,
      fuelPricePerUnit: params.fuel_price_bs_l,
      fuelEfficiency: params.fuel_efficiency_km_l,
      idleCongestionFactor: params.idle_congestion_factor,
      driverSalary: params.driver_salary_bs,
      laborChargesFactor: params.labor_charges_factor,
      driversPerVehicle: 1,
      maintenanceMonthly: params.maintenance_monthly_bs,
      maintenanceVarShare: params.maintenance_var_share,
      maintenanceFixedShare: params.maintenance_fixed_share,
      otherFixedMonthly: params.other_fixed_monthly_bs,
      vehicleReplacementValue: params.vehicle_replacement_value_bs,
      vehicleResidualValue: params.vehicle_residual_value_bs,
      vehicleUsefulLifeMonths: params.vehicle_useful_life_months,
      capitalReturnRateAnnual: params.capital_return_rate_annual,
      replacementReserveMonthly: params.replacement_reserve_monthly_bs ?? 0,
      fareCategories: _engineFareCategories,
      demandFactor: activeScenario.demandFactor,
      fuelPriceFactor: activeScenario.fuelPriceFactor,
      routes: _routesList,
      routeConciliationFactor: 1.004978,
    });

    const _totalRouteFleet = _routesList.reduce((acc, r) => acc + r.assignedFleet, 0);
    const _weightedCycleKm = _totalRouteFleet > 0
      ? _routesList.reduce((acc, r) => acc + r.cycleDistanceKm * r.assignedFleet, 0) / _totalRouteFleet
      : 27.72;

    const _calculatedRoutes = _engineOutput.routeResults?.map(r => {
      const routeFuel = calculateFuelCost({
        kmPerUnitMonth: r.kmMonth,
        fuelEfficiency: params.fuel_efficiency_km_l,
        fuelPricePerUnit: params.fuel_price_bs_l,
        idleCongestionFactor: params.idle_congestion_factor,
        fuelType: activeFuelType.code,
        priceFactor: activeScenario.fuelPriceFactor,
      });
      return {
        id: Number(r.id),
        union: r.unionName,
        line: r.lineName,
        distance: r.cycleDistanceKm,
        fleet: r.assignedFleet,
        kmMes: r.kmMonth,
        paxMes: r.paxMonth,
        routeFuel,
        routeOpex: r.routeOpex,
        routeReg: r.routeRegulatoryCost,
        routeRev: r.routeRevenue,
        routeProfit: r.routeProfit,
        isDeficit: r.isDeficit
      };
    }) || [];

    const _routeFuels = _calculatedRoutes.map(r => r.routeFuel);
    const _minRouteFuel = _routeFuels.length > 0 ? Math.min(..._routeFuels) : _engineOutput.costs.fuel;
    const _maxRouteFuel = _routeFuels.length > 0 ? Math.max(..._routeFuels) : _engineOutput.costs.fuel;

    return {
      engineFareCategories: _engineFareCategories,
      engineOutput: _engineOutput,
      days: params.operating_days_month,
      turns: params.turns_day,
      fleet: params.fleet_active,
      kmDay: params.km_network_day,
      demandDay: params.demand_network_day * activeScenario.demandFactor,
      dieselPrice: params.fuel_price_bs_l * activeScenario.fuelPriceFactor,
      unitKm: _engineOutput.kmPerUnitMonth,
      unitPax: _engineOutput.paxPerUnitMonth,
      ipk: _engineOutput.ipkSystem,
      fuelCost: _engineOutput.costs.fuel,
      maintVar: _engineOutput.costs.maintenanceVariable,
      maintFixed: _engineOutput.costs.maintenanceFixed,
      laborCost: _engineOutput.costs.laborTotal,
      otherFixed: _engineOutput.costs.otherFixed,
      opex: _engineOutput.costs.opexCash,
      depreciation: _engineOutput.costs.depreciation,
      allowedReturn: _engineOutput.costs.capitalReturn,
      regulatoryCost: _engineOutput.costs.totalRegulatory,
      technicalWeighted: _engineOutput.weightedTechnicalFare,
      currentWeighted: _engineOutput.currentWeightedFare,
      technicalAdultFare: _engineOutput.technicalAdultFare,
      activeWeightedFare: activeScenarioId === 'technical' ? _engineOutput.weightedTechnicalFare : _engineOutput.activeWeightedFare,
      activeAdultFare: activeScenarioId === 'technical' ? _engineOutput.technicalAdultFare : activeScenario.adultFare,
      monthlyRevenue: activeScenarioId === 'technical' ? _engineOutput.costs.totalRegulatory : _engineOutput.monthlyRevenuePerUnit,
      freeCash: activeScenarioId === 'technical' ? _engineOutput.costs.capitalReturn : _engineOutput.freeCashPerUnit,
      economicProfit: activeScenarioId === 'technical' ? 0 : _engineOutput.economicProfitPerUnit,
      householdIncome: activeScenarioId === 'technical'
        ? _engineOutput.costs.capitalReturn + _engineOutput.costs.laborTotal
        : _engineOutput.householdIncomePerUnit,
      calculatedRoutes: _calculatedRoutes,
      deficitRoutesCount: _engineOutput.deficitRoutesCount || 0,
      weightedCycleKm: _weightedCycleKm,
      minRouteFuel: _minRouteFuel,
      maxRouteFuel: _maxRouteFuel,
    };
  }, [params, fares, activeScenario, activeScenarioId]);

  const activePriceReport = React.useMemo<PriceChangeExecutiveReport>(() => {
    if (customPriceReport) return customPriceReport;
    return buildExecutivePriceReport({
      params,
      fares,
      scenarios,
      activeFuelType,
      oldPrice: 17.95,
      newPrice: params.fuel_price_bs_l,
      justification:
        'Línea base regulatoria oficial (Diésel Bs. 17,95/l). Al modificar el precio del combustible se recalculará automáticamente el impacto comparativo.',
      userEmail,
      userRole: activeRole,
      userOrg,
    });
  }, [customPriceReport, params, fares, scenarios, activeFuelType, userEmail, activeRole, userOrg]);

  const adultGapPct = technicalAdultFare > 0 ? ((activeAdultFare - technicalAdultFare) / technicalAdultFare) * 100 : 0;
  const coveragePct = regulatoryCost > 0 ? (monthlyRevenue / regulatoryCost) * 100 : 0;

  // =========================================================================
  // EXPORTACIÓN DINÁMICA A EXCEL CON VALORES MODIFICADOS EN VIVO
  // =========================================================================
  // =========================================================================
  // EXPORTACIÓN DINÁMICA A EXCEL CON VALORES MODIFICADOS EN VIVO (7-8 HOJAS)
  // =========================================================================
  const handleExportDynamicExcel = () => {
    try {
      exportDynamicExcelWorkbook({
        activeScenario,
        activeScenarioId,
        scenarios,
        vehicleTypes: initialVehicleTypes,
        userEmail,
        isSuperAdmin,
        params,
        fares,
        logs,
        activeFuelType,
        technicalAdultFare,
        activeAdultFare,
        technicalWeighted,
        activeWeightedFare,
        householdIncome,
        economicProfit,
        regulatoryCost,
        opex,
        depreciation,
        replacementReserve: params.replacement_reserve_monthly_bs ?? 0,
        allowedReturn,
        ipk,
        fleet,
        kmDay,
        demandDay,
        days,
        turns,
        unitKm,
        unitPax,
        dieselPrice,
        fuelCost,
        maintVar,
        maintFixed,
        laborCost,
        otherFixed,
        monthlyRevenue,
        currentWeighted,
        calculatedRoutes
      });
      setStatusMessage({ text: 'Libro maestro Excel exportado exitosamente con todas las hojas y datos actualizados.', type: 'success' });
    } catch (err: unknown) {
      console.error('Error generando Excel:', err);
      // Fallback a descarga del archivo maestro estático
      window.open('/Modelo_Profesional_Tarifario_Sucre_v3.2.1_Ecotraffic.xlsx', '_blank');
    }
  };


  const handleOpenEdit = (field: EditableParameterField, currentValue: number) => {
    if (!canEdit) {
      alert(`Acceso denegado: El rol '${activeRole}' no tiene permisos para modificar parámetros oficiales.`);
      return;
    }
    const src = getDataSourceDisplay(params, field);
    setEditField(field);
    setEditValue(currentValue);
    setEditSourceName(src.source_name === 'No registrado' ? '' : src.source_name);
    setEditSourceDate(
      src.source_date === 'No registrado' ? new Date().toISOString().slice(0, 10) : src.source_date
    );
    setEditSourceResponsible(
      src.source_responsible === 'No registrado' ? '' : src.source_responsible
    );
    setJustification('');
    setIsEditModalOpen(true);
  };

  const handleSaveParameter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (justification.length < 10) {
      alert('La justificación técnica debe contener al menos 10 caracteres para cumplir con los estándares de auditoría.');
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);

    const prevVal = params[editField] ?? 0;
    const nVal = Number(editValue);

    // P1-05 & P1-08: Validar y persistir en servidor ANTES de actualizar estado o bitácora
    let serverRes: Awaited<ReturnType<typeof updateSystemParameter>>;
    try {
      serverRes = await updateSystemParameter({
        sessionId: params.session_id,
        parameterId: params.id,
        field: editField,
        newValue: nVal,
        justification: justification,
        sourceName: editSourceName.trim() || undefined,
        sourceDate: editSourceDate.trim() || undefined,
        sourceResponsible: editSourceResponsible.trim() || undefined,
      });
    } catch (err) {
      setIsSubmitting(false);
      setStatusMessage({
        text: err instanceof Error ? err.message : 'Error de comunicación al persistir parámetro.',
        type: 'error',
      });
      return;
    }

    if (!serverRes.success) {
      setIsSubmitting(false);
      setStatusMessage({
        text: serverRes.error || 'No se pudo persistir el cambio en la base de datos.',
        type: 'error',
      });
      return;
    }

    const coupledKmDay =
      editField === 'turns_day' && Number(prevVal) > 0 && nVal !== Number(prevVal)
        ? Math.round(params.km_network_day * (nVal / Number(prevVal)))
        : null;

    if (coupledKmDay !== null) {
      try {
        const kmRes = await updateSystemParameter({
          sessionId: params.session_id,
          parameterId: params.id,
          field: 'km_network_day',
          newValue: coupledKmDay,
          justification: `Acoplamiento automático de red por ajuste de vueltas/día (${prevVal} → ${nVal}): ${justification}`,
        });
        if (!kmRes.success) {
          logError('dashboard:turnsCoupling', new Error(kmRes.error || 'Error acoplando km_network_day'));
        }
      } catch (err) {
        logError('dashboard:turnsCoupling', err);
      }
    }

    setParams(prev => {
      const next: SystemParameters = {
        ...prev,
        [editField]: nVal,
        ...(coupledKmDay !== null ? { km_network_day: coupledKmDay } : {}),
        ...(serverRes.dataSource
          ? {
              data_sources: {
                ...(prev.data_sources ?? {}),
                [editField]: serverRes.dataSource,
              },
            }
          : {}),
        version: prev.version + 1,
      };
      if (isFixedCostSubconceptKey(editField) || editField === 'operating_days_month') {
        next.other_fixed_monthly_bs =
          serverRes.otherFixedMonthlyBs ?? computeOtherFixedMonthly(next);
      }
      return next;
    });

    const confirmedLog: AuditLog = serverRes.auditEntry
      ? {
          ...serverRes.auditEntry,
          old_value: { [editField]: prevVal },
        }
      : {
          id: crypto.randomUUID(),
          session_id: params.session_id,
          user_email: userEmail,
          user_role: activeRole,
          user_organization: userOrg,
          action: 'CAMBIO_PARAMETRO',
          entity_name: 'system_parameters',
          field_name: editField,
          old_value: { [editField]: prevVal },
          new_value: { [editField]: nVal },
          justification: justification,
          created_at: new Date().toISOString(),
        };

    setLogs(prev => [confirmedLog, ...prev]);

    setIsSubmitting(false);
    setIsEditModalOpen(false);
    setStatusMessage({ 
      text: `Parámetro '${editField}' actualizado de ${prevVal} a ${nVal} con registro formal en bitácora de auditoría.`, 
      type: 'success' 
    });

    // 4. Generar Informe Ejecutivo automático ante cambio de precio legal de combustible
    if (editField === 'fuel_price_bs_l' && Number(prevVal) !== nVal) {
      const updatedParams = { ...params, fuel_price_bs_l: nVal };
      const generatedReport = buildExecutivePriceReport({
        params: updatedParams,
        fares,
        scenarios,
        activeFuelType,
        oldPrice: Number(prevVal),
        newPrice: nVal,
        justification,
        userEmail,
        userRole: activeRole,
        userOrg,
      });
      setCustomPriceReport(generatedReport);
      setIsPriceReportOpen(true);
    }
  };

  const handleSaveScenario = async (sc: ScenarioConfig) => {
    const res = await saveSharedScenario(sc);
    if (!res.success) {
      logError('dashboard:saveScenario', new Error(res.error || 'Error guardando escenario'));
      setStatusMessage({ text: res.error || 'No se pudo guardar el escenario en servidor.', type: 'error' });
      return;
    }

    setScenarios(prev => {
      const exists = prev.some(item => item.id === sc.id);
      return exists ? prev.map(item => item.id === sc.id ? sc : item) : [...prev, sc];
    });
    setActiveScenarioId(sc.id);
    setStatusMessage({ text: `Escenario '${sc.label}' guardado y activado exitosamente en el simulador.`, type: 'success' });
  };

  const handleDeleteScenario = async (scId: string) => {
    const res = await deleteSharedScenario(scId);
    if (!res.success) {
      logError('dashboard:deleteScenario', new Error(res.error || 'Error eliminando escenario'));
      setStatusMessage({ text: res.error || 'No se pudo eliminar el escenario en servidor.', type: 'error' });
      return;
    }

    const nextScenarios = scenarios.filter(item => item.id !== scId);
    setScenarios(nextScenarios);
    if (activeScenarioId === scId) {
      setActiveScenarioId(nextScenarios[0]?.id || 'technical');
    }
    setStatusMessage({ text: 'Escenario eliminado del simulador.', type: 'success' });
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (err) {
      logError('dashboard:logout', err);
    }
    try {
      localStorage.removeItem('tarfy_session');
    } catch (err) {
      logError('dashboard:cache', err);
    }
    setActiveRole('observador_publico');
    setUserEmail('observador@publico.local');
    setLogs([]);
    setViewMode('landing');
    setStatusMessage({ text: 'Sesión finalizada correctamente.', type: 'success' });
  };

  const handleAuthSuccess = (email: string, role: UserRole, org: string, tenantId?: string) => {
    setUserEmail(email);
    setActiveRole(role);
    setUserOrg(org);
    if (tenantId) setActiveTenantId(tenantId);
    setViewMode('dashboard');
    setStatusMessage({ text: `Sesión institucional iniciada: ${role} (${email})`, type: 'success' });
  };

  // Si está en modo Landing Page
  if (viewMode === 'landing') {
    return (
      <>
        <LandingPage
          onOpenLogin={() => {
            setAuthModalTab('login');
            setIsAuthModalOpen(true);
          }}
          onOpenDemo={() => {
            setAuthModalTab('register');
            setIsAuthModalOpen(true);
          }}
        />
        <AuthModal
          isOpen={isAuthModalOpen}
          initialTab={authModalTab}
          onClose={() => setIsAuthModalOpen(false)}
          onAuthSuccess={handleAuthSuccess}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#181B20] font-sans">
      

      {/* ========================================================================= */}
      {/* INTERFAZ DEL DASHBOARD (OCULTA AUTOMÁTICAMENTE AL IMPRIMIR PDF)            */}
      {/* ========================================================================= */}
      <div className="print:hidden pb-16">
        
        {/* Cabecera Superior Dual Institucional GAM Sucre */}
        <header className="sticky top-0 z-40 shadow-md">
          {/* Nivel 1: Franja Blanca Institucional GAMS */}
          <div className="bg-white border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
              {/* Branding GAMS + Tarify OS */}
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setViewMode('landing')}
                  className="flex items-center gap-3 group cursor-pointer focus:outline-none shrink-0"
                  title="Volver a la Portada Institucional GAM Sucre"
                >
                  <img
                    src="/logo_gams.png"
                    alt="GAM Sucre"
                    className="h-9 sm:h-10 w-auto object-contain transition-transform group-hover:scale-[1.02]"
                  />
                  <span className="h-7 w-px bg-slate-200 hidden sm:block" aria-hidden="true" />
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm sm:text-base tracking-tight text-[#181B20] whitespace-nowrap">
                      Tarify OS
                    </span>
                    <span className="text-[10px] bg-red-50 text-[#D32F2F] border border-red-200 px-2 py-0.5 rounded-full font-mono font-bold whitespace-nowrap">
                      R.M. 048/2026
                    </span>
                  </div>
                </button>
              </div>

              {/* Derecha Desktop: Estado + Identidad + Cerrar Sesión */}
              <div className="hidden lg:flex items-center gap-3 shrink-0">
                {/* Pill de Estado Realtime */}
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border bg-slate-50 border-slate-200 whitespace-nowrap">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${
                    realtimeStatus === 'connected'
                      ? 'bg-emerald-500 animate-pulse'
                      : realtimeStatus === 'local'
                      ? 'bg-[#E5A918]'
                      : realtimeStatus === 'connecting'
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-slate-400'
                  }`} />
                  <span className="text-slate-700 font-mono">
                    {realtimeStatus === 'connected'
                      ? 'En Vivo'
                      : realtimeStatus === 'local'
                      ? 'Local GAMS'
                      : realtimeStatus === 'connecting'
                      ? 'Conectando...'
                      : 'Offline'}
                  </span>
                </div>

                {/* Chip de Identidad Autenticada */}
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border bg-slate-50 border-slate-200 text-xs whitespace-nowrap">
                  <span className="font-bold flex items-center gap-1.5">
                    {activeRole === 'superadmin' && (
                      <span className="text-[#B47B00] flex items-center gap-1">
                        <svg className="w-3.5 h-3.5 text-[#E5A918]" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                        SuperAdmin
                      </span>
                    )}
                    {activeRole === 'admin_municipal' && (
                      <span className="text-emerald-700 flex items-center gap-1">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                        Admin GAMS
                      </span>
                    )}
                    {activeRole === 'consultor_ecotraffic' && (
                      <span className="text-sky-700 flex items-center gap-1">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                        </svg>
                        Consultor Técnico
                      </span>
                    )}
                    {activeRole === 'delegado_sindical' && (
                      <span className="text-indigo-700 flex items-center gap-1">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h8m-8 4h8m-8 4h4m-7 5h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2z" />
                        </svg>
                        Delegado Sindical
                      </span>
                    )}
                    {activeRole === 'observador_publico' && (
                      <span className="text-slate-600 flex items-center gap-1">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        Observador Público
                      </span>
                    )}
                  </span>
                  <span className="text-slate-300">|</span>
                  <span className="text-slate-600 font-mono text-[11px] max-w-[180px] truncate" title={userEmail}>
                    {userEmail}
                  </span>
                </div>

                {/* Botón Cerrar Sesión */}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="bg-white hover:bg-red-50 border border-slate-300 hover:border-[#E04438] text-slate-700 hover:text-[#D32F2F] text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                  title="Cerrar sesión y volver a la portada"
                >
                  <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  <span>Cerrar Sesión</span>
                </button>
              </div>

              {/* Botón Hamburguesa Móvil */}
              <div className="flex lg:hidden items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="p-2 rounded-xl bg-[#1F2328] hover:bg-[#2A2F36] border border-slate-700 text-white focus:outline-none cursor-pointer transition-colors"
                  aria-label="Abrir menú de navegación"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={isMobileMenuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* Nivel 2: Barra de Herramientas Carbón GAMS */}
          <div className="bg-[#1F2328] text-white border-b-2 border-[#E04438] hidden lg:block">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-11 flex items-center justify-between gap-4">
              {/* Izquierda: Navegación SuperAdmin o Leyenda Institucional */}
              {isSuperAdmin ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAdminPanelOpen(true)}
                    className="bg-[#E5A918]/15 hover:bg-[#E5A918]/25 text-[#E5A918] border border-[#E5A918]/40 text-xs font-bold px-3 py-1 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                    title="Abrir Panel SuperAdmin (Usuarios, Roles y Gobernanza)"
                  >
                    <svg className="w-3.5 h-3.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-6-3a2 2 0 11-4 0 2 2 0 014 0zm-2 4a5 5 0 00-4.546 2.916A5.986 5.986 0 0010 16a5.986 5.986 0 004.546-2.084A5 5 0 0010 11z" clipRule="evenodd" />
                    </svg>
                    <span>Panel SuperAdmin</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.location.href = '/admin/flota'}
                    className="hover:bg-white/10 text-slate-200 hover:text-white border border-transparent hover:border-white/15 text-xs font-semibold px-3 py-1 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                    title="Catálogo de Flota Multimodal"
                  >
                    <svg className="w-3.5 h-3.5 text-[#E5A918] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                    </svg>
                    <span>Flota</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.location.href = '/admin/mantenimiento'}
                    className="hover:bg-white/10 text-slate-200 hover:text-white border border-transparent hover:border-white/15 text-xs font-semibold px-3 py-1 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                    title="Editor de Plantillas de Mantenimiento"
                  >
                    <svg className="w-3.5 h-3.5 text-emerald-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span>Mantenimiento</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-slate-300 font-medium whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E5A918]" />
                  <span>Consola Econométrica COV · Secretaría Municipal de Movilidad Urbana</span>
                </div>
              )}

              {/* Derecha: Exportación Oficial */}
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="bg-[#2A2F36] hover:bg-[#343A43] border border-white/15 text-slate-100 text-xs font-semibold px-3 py-1 rounded-lg flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                  title="Descargar Dossier PDF Oficial Formateado"
                >
                  <svg className="w-3.5 h-3.5 text-[#E04438] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  <span>Reporte PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportDynamicExcel}
                  className="bg-emerald-700/25 hover:bg-emerald-700/40 border border-emerald-500/45 text-emerald-300 text-xs font-bold px-3 py-1 rounded-lg flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                  title="Descargar Excel con todas las modificaciones actuales del simulador"
                >
                  <svg className="w-3.5 h-3.5 text-emerald-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span>Excel .xlsx</span>
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Drawer Menu (Estilo Carbón GAMS) */}
          {isMobileMenuOpen && (
            <div className="lg:hidden bg-[#1F2328] text-white border-b-2 border-[#E04438] p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-white/10 text-xs">
                <span className="text-slate-400">Rol Autenticado:</span>
                <span className="font-bold text-[#E5A918]">
                  {activeRole.toUpperCase()}
                </span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-white/10 text-xs">
                <span className="text-slate-400">Usuario:</span>
                <span className="font-mono text-slate-200 font-semibold truncate max-w-[210px]">{userEmail}</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { window.print(); setIsMobileMenuOpen(false); }}
                  className="p-2.5 bg-[#2A2F36] hover:bg-[#343A43] border border-white/10 rounded-xl text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <svg className="w-4 h-4 text-[#E04438]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  <span>Reporte PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => { handleExportDynamicExcel(); setIsMobileMenuOpen(false); }}
                  className="p-2.5 bg-emerald-950/80 hover:bg-emerald-900 rounded-xl text-xs font-bold text-emerald-200 border border-emerald-500/45 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span>Excel .xlsx</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => { setIsScenarioModalOpen(true); setIsMobileMenuOpen(false); }}
                className="w-full py-2.5 bg-white/5 hover:bg-white/10 text-slate-100 font-bold text-xs rounded-xl border border-white/15 flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <svg className="w-4 h-4 text-[#E5A918]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
                <span>Gestionar y Crear Escenarios</span>
              </button>

              {isSuperAdmin && (
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => { setIsAdminPanelOpen(true); setIsMobileMenuOpen(false); }}
                    className="w-full py-2.5 bg-[#E5A918]/15 hover:bg-[#E5A918]/25 text-[#E5A918] font-bold text-xs rounded-xl border border-[#E5A918]/40 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-6-3a2 2 0 11-4 0 2 2 0 014 0zm-2 4a5 5 0 00-4.546 2.916A5.986 5.986 0 0010 16a5.986 5.986 0 004.546-2.084A5 5 0 0010 11z" clipRule="evenodd" />
                    </svg>
                    <span>Panel SuperAdmin</span>
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => { window.location.href = '/admin/flota'; setIsMobileMenuOpen(false); }}
                      className="py-2 bg-[#2A2F36] hover:bg-[#343A43] text-slate-100 font-semibold text-xs rounded-xl border border-white/10 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <svg className="w-3.5 h-3.5 text-[#E5A918]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                      <span>Flota</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { window.location.href = '/admin/mantenimiento'; setIsMobileMenuOpen(false); }}
                      className="py-2 bg-[#2A2F36] hover:bg-[#343A43] text-slate-100 font-semibold text-xs rounded-xl border border-white/10 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      </svg>
                      <span>Mantenimiento</span>
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => { setIsMobileMenuOpen(false); handleLogout(); }}
                className="w-full py-2.5 bg-[#D32F2F] hover:bg-[#B71C1C] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span>Cerrar Sesión</span>
              </button>
            </div>
          )}
        </header>

        {/* Main Workspace */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
          
          {/* Banner de Feedback */}
          {statusMessage && (
            <div className={`p-4 rounded-2xl text-xs font-semibold flex items-center justify-between border shadow-sm ${
              statusMessage.type === 'success' 
                ? 'bg-emerald-50 text-emerald-900 border-emerald-200' 
                : 'bg-rose-50 text-rose-900 border-rose-200'
            }`}>
              <span>{statusMessage.text}</span>
              <button onClick={() => setStatusMessage(null)} className="text-slate-400 hover:text-slate-700 font-bold">&times;</button>
            </div>
          )}

          {/* Header de Escenarios Dinámicos & Tecnología Multimodal */}
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
            {/* Franja Tricolor Institucional GAMS */}
            <div className="h-1 bg-gradient-to-r from-[#E5A918] via-[#B8BCC0] to-[#E04438]" />

            <div className="p-5 space-y-4">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Mesa de Concertación:</span>
                    <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Sesión Activa Oficial
                    </span>
                  </div>
                  <h2 className="text-lg font-black text-[#181B20] tracking-tight">
                    Escenarios de Negociación &amp; Regulación COV
                  </h2>
                </div>

                {/* Selector de Tecnología Vehicular Integrado (Estilo Carbón + Dorado GAMS) */}
                <div className="flex items-center gap-2 w-full md:w-auto">
                  <div className="relative flex items-center bg-[#1F2328] hover:bg-[#282D34] text-white px-3.5 py-2 rounded-2xl border border-slate-700/90 shadow-xs transition-all w-full md:w-auto">
                    <div className="flex items-center gap-2 shrink-0 mr-2 text-[#E5A918]">
                      <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                      <span className="text-[11px] font-bold text-slate-300 hidden sm:inline uppercase tracking-wider">Modo:</span>
                    </div>
                    
                    <select 
                      className="bg-transparent text-white font-bold text-xs outline-none cursor-pointer pr-7 appearance-none w-full md:w-auto z-10"
                      value={activeVehicleId}
                      onChange={(e) => {
                        const vId = e.target.value;
                        setActiveVehicleId(vId);
                        if (!vId) return;
                        const v = initialVehicleTypes?.find(vt => vt.id === vId);
                        if (v) {
                          const maint = initialMaintenanceTemplates?.find(m => m.vehicle_type_id === vId);
                          const maintCost = maint ? maint.total_monthly_cost : params.maintenance_monthly_bs;
                          
                          setParams(prev => ({
                            ...prev,
                            fuel_efficiency_km_l: v.fuel_efficiency || prev.fuel_efficiency_km_l,
                            idle_congestion_factor: v.idle_congestion_factor || prev.idle_congestion_factor,
                            vehicle_replacement_value_bs: v.replacement_value || prev.vehicle_replacement_value_bs,
                            vehicle_residual_value_bs: v.residual_value || prev.vehicle_residual_value_bs,
                            vehicle_useful_life_months: v.useful_life_months || prev.vehicle_useful_life_months,
                            maintenance_monthly_bs: maintCost
                          }));
                          if (v.fuel_types) {
                            setActiveFuelType({ code: v.fuel_types?.code || 'diesel', name: v.fuel_types?.name || 'Diésel', unit: v.fuel_types?.unit || 'litro' });
                          }
                        }
                      }}
                    >
                      <option value="" className="bg-[#1F2328] text-white">Nissan Civilian Diésel (Oficial Sucre)</option>
                      {initialVehicleTypes?.map(v => (
                        <option key={v.id} value={v.id} className="bg-[#1F2328] text-white">
                          {v.transport_modes?.name || 'Vehículo'} — {v.brand} {v.model} ({v.fuel_types?.name || 'Combustible'})
                        </option>
                      ))}
                    </select>

                    <div className="absolute right-3 pointer-events-none flex items-center gap-1.5 text-slate-400">
                      <span className="px-2 py-0.5 bg-[#E5A918]/20 text-[#E5A918] border border-[#E5A918]/35 text-[9px] font-mono font-extrabold rounded-md uppercase hidden lg:inline">
                        {activeFuelType?.name || 'Diésel'}
                      </span>
                      <svg className="w-3.5 h-3.5 text-[#E5A918]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>

              {/* Controles de Escenarios */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-slate-100">
                <div className="bg-slate-100/90 p-1 rounded-2xl flex flex-wrap gap-1 flex-1 md:flex-initial border border-slate-200/80">
                  {scenarios.map(sc => {
                    const isActive = activeScenarioId === sc.id;
                    const displayLabel = sc.id === 'technical' ? `Técnica (Bs. ${fmt(technicalAdultFare, 2)})` : sc.label;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => setActiveScenarioId(sc.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                          isActive
                            ? 'bg-[#D32F2F] text-white shadow-sm font-bold'
                            : 'text-slate-700 hover:text-[#181B20] hover:bg-white/80'
                        }`}
                      >
                        <span className={isActive ? 'text-white' : (sc.color || 'text-slate-700')}>{displayLabel}</span>
                        {sc.badge && (
                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-extrabold ${
                            isActive
                              ? 'bg-white/20 text-white border border-white/30'
                              : sc.badge === 'DÉFICIT'
                              ? 'bg-rose-100 text-rose-800'
                              : sc.badge === 'EQUILIBRIO'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {sc.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPriceReportOpen(true)}
                    className="px-3.5 py-1.5 bg-[#1F2328] hover:bg-[#2B3138] text-white border border-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                    title="Ver Informe Ejecutivo de Variación de Precio Legal"
                  >
                    <svg className="w-3.5 h-3.5 text-[#E5A918] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <span>Informe Ejecutivo ({activeFuelType.name}: Bs. {fmt(params.fuel_price_bs_l, 2)})</span>
                  </button>

                  {/* Botón Abrir Gestor de Escenarios */}
                  <button
                    type="button"
                    onClick={() => setIsScenarioModalOpen(true)}
                    className="px-3.5 py-1.5 bg-red-50 hover:bg-red-100 text-[#D32F2F] border border-red-200 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                    title="Crear, editar o eliminar escenarios"
                  >
                    <svg className="w-3.5 h-3.5 text-[#D32F2F] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                    </svg>
                    <span>Gestionar Escenarios</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 6 Tarjetas KPI Institucionales GAMS */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {/* Card 1: Tarifa Adulto */}
            <div className={`bg-white rounded-2xl border border-slate-200/90 border-t-2 ${adultGapPct >= -0.2 ? 'border-t-emerald-600' : 'border-t-[#E04438]'} p-4 shadow-xs hover:shadow-sm transition-shadow`}>
              <div className="flex items-start justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tarifa Adulto</span>
                <span className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${adultGapPct >= -0.2 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-[#D32F2F]'}`}>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </span>
              </div>
              <div className="text-2xl font-black text-[#181B20] mt-1.5 font-mono tabular-nums">
                Bs. {fmt(activeAdultFare, 2)}
              </div>
              <div className={`text-[11px] font-semibold mt-1 flex items-center gap-1 tabular-nums ${adultGapPct >= -0.2 ? 'text-emerald-700' : 'text-[#D32F2F]'}`}>
                <span>{adultGapPct >= 0 ? '+' : ''}{adultGapPct.toFixed(1)}% s/ técnica</span>
              </div>
            </div>

            {/* Card 2: Tarifa Técnica Eq. */}
            <div className="bg-white rounded-2xl border border-slate-200/90 border-t-2 border-t-[#1F2328] p-4 shadow-xs hover:shadow-sm transition-shadow">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tarifa Técnica Eq.</span>
                <span className="w-6 h-6 rounded-lg bg-slate-100 text-[#1F2328] flex items-center justify-center shrink-0">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                  </svg>
                </span>
              </div>
              <div className="text-2xl font-black text-[#181B20] mt-1.5 font-mono tabular-nums">
                Bs. {fmt(technicalAdultFare, 2)}
              </div>
              <div className="text-[11px] text-slate-600 font-semibold mt-1">
                Equilibrio financiero
              </div>
            </div>

            {/* Card 3: Tarifa Ponderada */}
            <div className="bg-white rounded-2xl border border-slate-200/90 border-t-2 border-t-[#E5A918] p-4 shadow-xs hover:shadow-sm transition-shadow">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tarifa Ponderada</span>
                <span className="w-6 h-6 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
                  </svg>
                </span>
              </div>
              <div className="text-2xl font-black text-[#181B20] mt-1.5 font-mono tabular-nums">
                Bs. {fmt(activeWeightedFare, 4)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1 font-mono tabular-nums">
                Téc: Bs. {fmt(technicalWeighted, 4)}
              </div>
            </div>

            {/* Card 4: Ingreso Hogar */}
            <div className="bg-white rounded-2xl border border-slate-200/90 border-t-2 border-t-emerald-600 p-4 shadow-xs hover:shadow-sm transition-shadow">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Ingreso Hogar</span>
                <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                </span>
              </div>
              <div className="text-2xl font-black text-[#181B20] mt-1.5 font-mono tabular-nums">
                Bs. {fmt(Math.round(householdIncome), 0)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Salario + Retorno mes
              </div>
            </div>

            {/* Card 5: Utilidad Excedente */}
            <div className={`bg-white rounded-2xl border border-slate-200/90 border-t-2 ${economicProfit >= 0 ? 'border-t-emerald-600' : 'border-t-[#E04438]'} p-4 shadow-xs hover:shadow-sm transition-shadow`}>
              <div className="flex items-start justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Utilidad Excedente</span>
                <span className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${economicProfit >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-[#D32F2F]'}`}>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </span>
              </div>
              <div className={`text-2xl font-black mt-1.5 font-mono tabular-nums ${economicProfit >= 0 ? 'text-emerald-700' : 'text-[#D32F2F]'}`}>
                Bs. {fmt(Math.round(economicProfit), 0)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Sobre WACC 11%
              </div>
            </div>

            {/* Card 6: Mantenimiento v2 */}
            <div className="bg-white rounded-2xl border border-slate-200/90 border-t-2 border-t-slate-500 p-4 shadow-xs hover:shadow-sm transition-shadow">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Mantenimiento v2</span>
                <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  </svg>
                </span>
              </div>
              <div className="text-2xl font-black text-[#181B20] mt-1.5 font-mono tabular-nums">
                Bs. {fmt(params.maintenance_monthly_bs, 2)}
              </div>
              <div className="text-[11px] text-emerald-700 font-bold mt-1">
                -32,7% Ahorro auditado
              </div>
            </div>
          </div>

          {/* Banner de Diagnóstico Técnico Institucional GAMS */}
          <div className="bg-white rounded-2xl border border-slate-200/90 border-l-4 border-l-[#E5A918] p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#1F2328] text-[#E5A918] flex items-center justify-center shrink-0 mt-0.5">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="space-y-2 flex-1 min-w-0">
                <div className="text-xs text-slate-800 leading-relaxed font-medium">
                  <strong className="text-[#181B20]">Diagnóstico Técnico ({activeScenarioId === 'technical' ? `Técnica (Bs. ${fmt(technicalAdultFare, 2)})` : activeScenario.label}):</strong> Con la tarifa propuesta de <strong>Bs. {fmt(activeAdultFare, 2)}</strong> (diésel a <strong>Bs. {fmt(dieselPrice, 2)}/{activeFuelType.unit}</strong>), el microbús recauda <strong>Bs. {fmt(monthlyRevenue, 0)}/mes</strong>, cubriendo el <strong className={coveragePct >= 99.5 ? 'text-emerald-700' : 'text-[#D32F2F]'}>{coveragePct.toFixed(1)}%</strong> del costo regulatorio (Bs. {fmt(regulatoryCost, 0)}/mes) y generando un ingreso hogar de <strong>Bs. {fmt(householdIncome, 0)}/mes</strong>.
                  {coveragePct < 99.5 && (
                    <span className="ml-1.5 text-[#D32F2F] font-bold">
                      Déficit mensual de Bs. {fmt(regulatoryCost - monthlyRevenue, 0)} por unidad.
                    </span>
                  )}
                </div>

                {/* Barra Visual de Cobertura Regulatoria */}
                <div className="flex items-center gap-3 max-w-md">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                    Cobertura COV
                  </span>
                  <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/80">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        coveragePct >= 99.5 ? 'bg-emerald-500' : 'bg-[#E04438]'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, coveragePct))}%` }}
                    />
                  </div>
                  <span className={`text-[11px] font-mono font-bold tabular-nums whitespace-nowrap ${
                    coveragePct >= 99.5 ? 'text-emerald-700' : 'text-[#D32F2F]'
                  }`}>
                    {coveragePct.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end lg:self-center">
              <span className="px-3 py-1.5 rounded-xl bg-[#1F2328] text-[#E5A918] text-[11px] font-mono font-bold whitespace-nowrap tabular-nums">
                IPK: {fmt(ipk, 2)} pax/km
              </span>
            </div>
          </div>

          {/* Barra de Pestañas de Hojas (Pill Container GAMS) */}
          <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs flex gap-1 overflow-x-auto no-scrollbar scroll-smooth">
            {[
              { id: 'resumen' as TabType, label: 'Resumen Ejecutivo & COV' },
              { id: 'cov' as TabType, label: 'Estructura COV Detallada' },
              { id: 'propietario' as TabType, label: 'Economía del Propietario' },
              { id: 'mantenimiento' as TabType, label: 'Mantenimiento Nissan' },
              { id: 'parametros' as TabType, label: 'Supuestos & Productividad' },
              { id: 'tarifas' as TabType, label: 'Categoría Social' },
              { id: 'rutas' as TabType, label: `32 Rutas (${deficitRoutesCount} deficitarias)` },
              ...(isSuperAdmin ? [{ id: 'auditoria' as TabType, label: `Bitácora de Auditoría (${logs?.length || 0} logs)` }] : [])
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#D32F2F] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: RESUMEN & COV */}
          {activeTab === 'resumen' && (
            <div className="space-y-6">
              {/* Matriz Comparativa de Simulación de Escenarios en Vivo */}
              <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs">
                <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Simulación Comparativa de Escenarios (Nueva Realidad: {activeFuelType.name} Bs. {fmt(params.fuel_price_bs_l, 2)}/{activeFuelType.unit})
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Haz clic en cualquier escenario para activarlo en el tablero. Evaluación automática frente al equilibrio técnico (Bs. {fmt(technicalAdultFare, 2)}).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPriceReportOpen(true)}
                    className="px-3 py-1.5 bg-[#1F2328] hover:bg-[#2B3138] text-[#E5A918] border border-slate-700 rounded-xl text-[11px] font-bold transition-all cursor-pointer"
                  >
                    Ver Informe Ejecutivo (Bs. {fmt(activePriceReport.oldPrice, 2)} &rarr; Bs. {fmt(activePriceReport.newPrice, 2)})
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100/80 text-slate-600 text-[11px] border-b border-slate-200">
                        <th className="py-2.5 px-4">Escenario</th>
                        <th className="py-2.5 px-3 text-right">Tarifa Adulto</th>
                        <th className="py-2.5 px-3 text-right">Recaudación/Mes</th>
                        <th className="py-2.5 px-3 text-right">Cobertura</th>
                        <th className="py-2.5 px-3 text-right">Brecha vs Técnica</th>
                        <th className="py-2.5 px-3 text-right">Ingreso Hogar</th>
                        <th className="py-2.5 px-4 text-center">Dictamen</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                      {activePriceReport.scenarioImpacts.map(item => (
                        <tr
                          key={item.id}
                          onClick={() => setActiveScenarioId(item.id)}
                          className={`cursor-pointer transition-colors ${
                            activeScenarioId === item.id
                              ? 'bg-red-50/60 font-bold'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-2.5 px-4 font-sans font-bold text-slate-900">{item.label}</td>
                          <td className="py-2.5 px-3 text-right font-bold">Bs. {fmt(item.adultFare, 2)}</td>
                          <td className="py-2.5 px-3 text-right">Bs. {fmt(item.revenueAfter, 2)}</td>
                          <td className={`py-2.5 px-3 text-right font-bold ${item.coveragePct >= 100 ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {item.coveragePct.toFixed(1)}%
                          </td>
                          <td className={`py-2.5 px-3 text-right font-bold ${item.gapVsTechBs >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {item.gapVsTechBs >= 0 ? '+' : ''}Bs. {fmt(item.gapVsTechBs, 2)}
                          </td>
                          <td className="py-2.5 px-3 text-right">Bs. {fmt(item.householdIncomeAfter, 2)}</td>
                          <td className="py-2.5 px-4 text-center font-sans">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                item.status === 'VIABLE'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : item.status === 'EQUILIBRIO'
                                  ? 'bg-amber-100 text-amber-900'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Parámetros Auditados */}
              <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Parámetros Operativos del Sistema</h3>
                    <p className="text-[11px] text-slate-500">
                      Valores editables con validación de rangos, procedencia y auditoría (SICOES CM-291/26)
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setIsImportModalOpen(true)}
                        className="px-2.5 py-1 rounded-xl text-[10px] font-bold bg-[#1F2328] hover:bg-slate-800 text-[#E5A918] border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Importar .xlsx
                      </button>
                    )}
                    <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                      canEdit ? 'bg-blue-100 text-blue-800 border border-blue-200' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {canEdit ? 'Edición Habilitada' : 'Solo Lectura'}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { key: 'fuel_price_bs_l' as const, label: `Precio ${activeFuelType.name}`, val: params.fuel_price_bs_l, unit: `Bs/${activeFuelType.unit}` },
                    { key: 'fuel_efficiency_km_l' as const, label: `Rendimiento ${activeFuelType.name}`, val: params.fuel_efficiency_km_l, unit: `km/${activeFuelType.unit} (+15% ralentí)` },
                    { key: 'maintenance_monthly_bs' as const, label: 'Mantenimiento Mensual v2', val: params.maintenance_monthly_bs, unit: 'Bs/mes' },
                    { key: 'driver_salary_bs' as const, label: 'Salario Chofer Profesional', val: params.driver_salary_bs, unit: 'Bs/mes (+8,33% aguinaldo)' },
                    { key: 'fleet_active' as const, label: 'Flota Activa en Servicio', val: params.fleet_active, unit: 'vehículos' },
                    { key: 'turns_day' as const, label: 'Vueltas por Día / Unidad', val: params.turns_day, unit: 'vueltas/día' },
                    { key: 'operating_days_month' as const, label: 'Días Operativos al Mes', val: params.operating_days_month, unit: 'días/mes' },
                    { key: 'demand_network_day' as const, label: 'Demanda Diaria Total', val: params.demand_network_day, unit: 'pasajeros/día' },
                    { key: 'km_network_day' as const, label: 'Producción de Red (GPS)', val: params.km_network_day, unit: 'km/día' },
                    { key: 'replacement_reserve_monthly_bs' as const, label: 'Reserva de Reposición (Separada)', val: params.replacement_reserve_monthly_bs ?? 0, unit: 'Bs/mes (base 0)' },
                    ...FIXED_COST_SUBCONCEPTS.map((sub) => ({
                      key: sub.key,
                      label: sub.label,
                      val: params[sub.key] ?? sub.defaultValue,
                      unit: sub.unitLabel,
                    })),
                  ].map(item => {
                    const src = getDataSourceDisplay(params, item.key);
                    return (
                      <div
                        key={item.key}
                        onClick={() => canEdit && handleOpenEdit(item.key, item.val)}
                        className={`p-3 rounded-2xl border flex justify-between items-start gap-2 transition-all ${
                          canEdit
                            ? 'border-slate-200/80 hover:border-[#D32F2F] hover:bg-red-50/20 cursor-pointer shadow-2xs active:scale-98'
                            : 'border-slate-100 bg-slate-50 cursor-not-allowed opacity-90'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-slate-700 leading-snug">{item.label}</div>
                          <div className="text-[10px] text-slate-400">{item.unit}</div>
                          <div className="text-[9px] text-slate-500 mt-1 truncate" title={`Fuente: ${src.source_name} | Resp: ${src.source_responsible}`}>
                            Fuente: {src.source_name}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-xs font-black text-slate-900 font-mono">
                            {fmt(item.val, item.val % 1 !== 0 ? 2 : 0)}
                          </span>
                          {canEdit && (
                            <span className="flex items-center justify-end gap-1 text-[9px] text-[#D32F2F] font-bold mt-0.5">
                              <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                              </svg>
                              Editar
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Estructura de Costos COV */}
              <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Estructura del Costo Regulatorio (COV)</h3>
                  <p className="text-[11px] text-slate-500">Costo mensual total por unidad: Bs. {fmt(regulatoryCost, 2)}</p>
                </div>

                <div className="space-y-3">
                  {[
                    { name: `Combustible ${activeFuelType?.name || 'Diésel'} (+${Math.round(params.idle_congestion_factor * 100)}% congestión)`, val: fuelCost, share: (fuelCost / regulatoryCost) * 100, color: 'bg-blue-600' },
                    { name: 'Mantenimiento Auditado v2 (Variable + Fijo)', val: params.maintenance_monthly_bs, share: (params.maintenance_monthly_bs / regulatoryCost) * 100, color: 'bg-teal-600' },
                    { name: 'Personal de Conducción (Sueldo + Aguinaldo)', val: laborCost, share: (laborCost / regulatoryCost) * 100, color: 'bg-orange-500' },
                    { name: 'Costos Administrativos y Seguros', val: otherFixed, share: (otherFixed / regulatoryCost) * 100, color: 'bg-amber-500' },
                    { name: 'Costo de Capital (Depreciación + WACC 11%)', val: depreciation + allowedReturn, share: ((depreciation + allowedReturn) / regulatoryCost) * 100, color: 'bg-emerald-600' }
                  ].map(cost => (
                    <div key={cost.name}>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="text-slate-700">{cost.name}</span>
                        <span className="text-slate-900 font-mono font-bold">Bs. {fmt(Math.round(cost.val), 0)} ({fmt(cost.share, 1)}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div className={`h-full ${cost.color}`} style={{ width: `${cost.share}%` }}></div>
                      </div>
                      {cost.color === 'bg-blue-600' && (
                        <p className="text-[10px] text-slate-500 mt-1 font-mono">
                          Equivalencia: {fmt(kmDay / fleet, 2)} km/ud/día ({fmt(turns, 1)} vtas &times; {fmt(weightedCycleKm, 2)} km + 0,5% conc.) &middot; Banda 32 rutas: Bs. {fmt(minRouteFuel, 0)} &ndash; Bs. {fmt(maxRouteFuel, 0)}/mes
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 text-xs space-y-1.5 mt-2">
                  <div className="flex justify-between">
                    <span className="text-slate-600">OPEX Efectivo en Caja:</span>
                    <strong className="text-slate-900 font-mono">Bs. {fmt(opex, 2)} / mes</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Depreciación Lineal del Activo ({params.vehicle_useful_life_months} meses):</span>
                    <strong className="text-slate-900 font-mono">Bs. {fmt(depreciation, 2)} / mes</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Reserva o Provisión para Reposición (separada):</span>
                    <strong className="text-slate-900 font-mono">Bs. {fmt(params.replacement_reserve_monthly_bs ?? 0, 2)} / mes</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Retorno Justo al Capital (11% WACC):</span>
                    <strong className="text-slate-900 font-mono">Bs. {fmt(allowedReturn, 2)} / mes</strong>
                  </div>
                  <div className="border-t border-slate-200 pt-2 flex justify-between font-bold text-slate-900">
                    <span>COSTO ECONÓMICO REGULATORIO TOTAL:</span>
                    <span className="text-emerald-700 font-mono font-black text-sm">Bs. {fmt(regulatoryCost, 2)} / mes</span>
                  </div>
                </div>
              </div>
            </div>
            </div>
          )}

          {/* TAB: ESTRUCTURA COV DETALLADA (Hoja COSTOS_OPERACION_COV) */}
          {activeTab === 'cov' && (
            <SheetCostosOperacionCov 
              params={params} 
              fuelPrice={dieselPrice} 
              maintenanceMonthly={params.maintenance_monthly_bs} 
            />
          )}

          {/* TAB: ECONOMÍA DEL PROPIETARIO (Hoja ECONOMIA_PROPIETARIO) */}
          {activeTab === 'propietario' && (
            <SheetEconomiaPropietario
              params={params}
              activeFuelType={activeFuelType}
            />
          )}

          {/* TAB: MANTENIMIENTO NISSAN 52 ÍTEMS (Hoja MANTENIMIENTO_NISSAN) */}
          {activeTab === 'mantenimiento' && (
            <SheetMantenimientoNissan 
              maintenanceMonthly={params.maintenance_monthly_bs} 
            />
          )}

          {/* TAB: SUPUESTOS & PARÁMETROS MAESTROS (Hoja SUPUESTOS_PARAMETROS) */}
          {activeTab === 'parametros' && (
            <SheetSupuestosParametros 
              params={params} 
            />
          )}

          {/* TAB: TARIFAS POR CATEGORÍA SOCIAL (Hoja TARIFAS_CATEGORIA) */}
          {activeTab === 'tarifas' && (
            <SheetTarifasCategoria
              fares={fares}
              activeScenario={activeScenario}
              activeScenarioId={activeScenarioId}
              technicalAdultFare={technicalAdultFare}
              technicalWeighted={technicalWeighted}
              activeWeightedFare={activeWeightedFare}
              currentWeighted={currentWeighted}
              demandDay={demandDay}
              fmt={fmt}
            />
          )}

          {/* TAB: 32 RUTAS URBANAS */}
          {activeTab === 'rutas' && (
            <SheetRentabilidadRutas
              calculatedRoutes={calculatedRoutes}
              deficitRoutesCount={deficitRoutesCount}
              activeScenarioLabel={activeScenario.label}
              fmt={fmt}
            />
          )}

          {/* TAB: BITÁCORA DE AUDITORÍA (SOLO VISIBLE PARA SUPERADMIN) */}
          {isSuperAdmin && activeTab === 'auditoria' && (
            <SheetBitacoraAuditoria logs={logs} />
          )}

        </main>
      </div>

      {/* ========================================================================= */}
      {/* DOSSIER TÉCNICO OFICIAL DE IMPRESIÓN / PDF (SOLO VISIBLE AL EXPORTAR)     */}
      {/* ========================================================================= */}
      <div className="hidden print:block p-8 font-sans bg-white text-slate-900">
        
        {/* Encabezado Oficial GAMS & Ecotraffic */}
        <div className="border-b-2 border-slate-900 pb-4 mb-6 flex justify-between items-start">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-black uppercase tracking-widest text-slate-700">ESTADO PLURINACIONAL DE BOLIVIA</span>
            </div>
            <h1 className="text-xl font-black text-slate-950">GOBIERNO AUTÓNOMO MUNICIPAL DE SUCRE</h1>
            <p className="text-xs text-slate-700 font-bold uppercase tracking-tight">DIRECCIÓN DE TRÁFICO, TRANSPORTE Y VIALIDAD</p>
            <p className="text-sm font-black text-blue-950 mt-2">
              DOSSIER TÉCNICO OFICIAL DE GOBERNANZA TARIFARIA — ESCENARIO {activeScenario.label.toUpperCase()}
            </p>
          </div>
          <div className="text-right text-xs text-slate-700">
            <span className="font-black text-slate-950">CONSULTORÍA: ECOTRAFFIC</span><br/>
            <span>Código de Sesión: {params.session_id.slice(0, 8).toUpperCase()}</span><br/>
            <span>Fecha de Dictamen: {new Date().toLocaleDateString('es-BO')}</span><br/>
            <span>Sucre, Chuquisaca, Bolivia</span>
          </div>
        </div>

        {/* Dictamen Resumen */}
        <div className="space-y-4 text-xs">
          
          <div className="p-4 bg-slate-50 border-2 border-slate-300 rounded-xl space-y-1">
            <div className="font-black text-slate-900 text-sm">DICTAMEN TÉCNICO DE EQUILIBRIO FINANCIERO:</div>
            <p className="text-slate-800 leading-relaxed">
              La tarifa oficial acordada para la categoría <strong>Adulto de Bs. {fmt(activeAdultFare, 2)}</strong> representa una tarifa ponderada de red de <strong>Bs. {fmt(activeWeightedFare, 4)}</strong>. Esta recaudación cubre el <strong>100% del costo regulatorio mensual de Bs. {fmt(regulatoryCost, 2)}</strong> (OPEX Bs. {fmt(opex, 2)} + Reposición de Flota Bs. {fmt(depreciation, 2)} + Retorno WACC 11% Bs. {fmt(allowedReturn, 2)}), garantizando un ingreso digno al operador de <strong>Bs. {fmt(householdIncome, 0)}/mes</strong> y preservando el poder adquisitivo ciudadano.
            </p>
          </div>

          {/* Cuadro Resumen Econométrico */}
          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="p-2 border border-slate-400 rounded bg-slate-50">
              <div className="text-[10px] text-slate-500 font-bold">TARIFA ADULTO</div>
              <div className="text-base font-black text-slate-950">Bs. {fmt(activeAdultFare, 2)}</div>
            </div>
            <div className="p-2 border border-slate-400 rounded bg-slate-50">
              <div className="text-[10px] text-slate-500 font-bold">TARIFA TÉCNICA EQ.</div>
              <div className="text-base font-black text-slate-950">Bs. {fmt(technicalAdultFare, 2)}</div>
            </div>
            <div className="p-2 border border-slate-400 rounded bg-slate-50">
              <div className="text-[10px] text-slate-500 font-bold">INGRESO HOGAR / MES</div>
              <div className="text-base font-black text-slate-950">Bs. {fmt(householdIncome, 0)}</div>
            </div>
            <div className="p-2 border border-slate-400 rounded bg-slate-50">
              <div className="text-[10px] text-slate-500 font-bold">UTILIDAD EXCEDENTE</div>
              <div className="text-base font-black text-emerald-900">+Bs. {fmt(economicProfit, 0)}</div>
            </div>
          </div>

          {/* Matriz Tarifaria Oficial */}
          <div>
            <div className="font-bold text-slate-900 mb-1">1. Matriz de Tarifas por Categoría Social:</div>
            <table className="w-full border-collapse border border-slate-400 text-xs">
              <thead>
                <tr className="bg-slate-200 text-slate-900 font-bold">
                  <th className="border border-slate-400 p-1.5 text-left">Categoría de Pasajero</th>
                  <th className="border border-slate-400 p-1.5 text-right">% Demanda</th>
                  <th className="border border-slate-400 p-1.5 text-right">Viajes / Día</th>
                  <th className="border border-slate-400 p-1.5 text-right">Tarifa Vigente (Bs)</th>
                  <th className="border border-slate-400 p-1.5 text-right">Tarifa Técnica Eq. (Bs)</th>
                  <th className="border border-slate-400 p-1.5 text-right bg-slate-300 font-black">Tarifa Social Oficial (Bs)</th>
                </tr>
              </thead>
              <tbody>
                {fares.map(f => (
                  <tr key={f.name}>
                    <td className="border border-slate-400 p-1.5 font-semibold">{f.name}</td>
                    <td className="border border-slate-400 p-1.5 text-right font-mono">{fmt(f.demand_share * 100, 1)}%</td>
                    <td className="border border-slate-400 p-1.5 text-right font-mono">{fmt(f.daily_trips, 0)}</td>
                    <td className="border border-slate-400 p-1.5 text-right font-mono">Bs. {fmt(f.fare_current_bs, 2)}</td>
                    <td className="border border-slate-400 p-1.5 text-right font-mono">Bs. {fmt(f.fare_technical_bs, 4)}</td>
                    <td className="border border-slate-400 p-1.5 text-right font-mono font-bold bg-slate-100">
                      Bs. {fmt(activeScenarioId === 'social1' ? f.fare_social_1_bs : f.fare_social_2_bs, 2)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-100 font-bold border-t-2 border-slate-900">
                  <td className="border border-slate-400 p-1.5">PROMEDIO PONDERADO DE RED</td>
                  <td className="border border-slate-400 p-1.5 text-right">100%</td>
                  <td className="border border-slate-400 p-1.5 text-right">{fmt(demandDay, 0)}</td>
                  <td className="border border-slate-400 p-1.5 text-right">Bs. {fmt(currentWeighted, 4)}</td>
                  <td className="border border-slate-400 p-1.5 text-right">Bs. {fmt(technicalWeighted, 4)}</td>
                  <td className="border border-slate-400 p-1.5 text-right font-black bg-slate-200">Bs. {fmt(activeWeightedFare, 4)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Desglose de Costos de Operación Vehicular (COV) */}
          <div className="pt-2">
            <div className="font-bold text-slate-900 mb-1">2. Estructura Mensual del Costo Regulatorio por Unidad (Nissan Civilian):</div>
            <table className="w-full border-collapse border border-slate-400 text-xs">
              <tbody>
                <tr>
                  <td className="border border-slate-400 p-1.5 font-semibold">Combustible {activeFuelType?.name || 'Diésel'} (Rendimiento {params.fuel_efficiency_km_l} km/{activeFuelType?.unit || 'l'} + {Math.round(params.idle_congestion_factor * 100)}% congestión)</td>
                  <td className="border border-slate-400 p-1.5 text-right font-mono">Bs. {fmt(fuelCost, 2)}</td>
                  <td className="border border-slate-400 p-1.5 text-right font-mono">{fmt((fuelCost / regulatoryCost) * 100, 1)}%</td>
                </tr>
                <tr>
                  <td className="border border-slate-400 p-1.5 font-semibold">Mantenimiento Auditado v2 (Planilla oficial 52 ítems)</td>
                  <td className="border border-slate-400 p-1.5 text-right font-mono">Bs. {fmt(params.maintenance_monthly_bs, 2)}</td>
                  <td className="border border-slate-400 p-1.5 text-right font-mono">{fmt((params.maintenance_monthly_bs / regulatoryCost) * 100, 1)}%</td>
                </tr>
                <tr>
                  <td className="border border-slate-400 p-1.5 font-semibold">Costo Laboral Chofer Profesional (Sueldo Bs. 3.300 + 8.33% aguinaldo)</td>
                  <td className="border border-slate-400 p-1.5 text-right font-mono">Bs. {fmt(laborCost, 2)}</td>
                  <td className="border border-slate-400 p-1.5 text-right font-mono">{fmt((laborCost / regulatoryCost) * 100, 1)}%</td>
                </tr>
                <tr>
                  <td className="border border-slate-400 p-1.5 font-semibold">Costos Administrativos, Seguros e Inspecciones</td>
                  <td className="border border-slate-400 p-1.5 text-right font-mono">Bs. {fmt(otherFixed, 2)}</td>
                  <td className="border border-slate-400 p-1.5 text-right font-mono">{fmt((otherFixed / regulatoryCost) * 100, 1)}%</td>
                </tr>
                <tr>
                  <td className="border border-slate-400 p-1.5 font-semibold">Reserva de Reposición Vehicular (Vida útil 10 años)</td>
                  <td className="border border-slate-400 p-1.5 text-right font-mono">Bs. {fmt(depreciation, 2)}</td>
                  <td className="border border-slate-400 p-1.5 text-right font-mono">{fmt((depreciation / regulatoryCost) * 100, 1)}%</td>
                </tr>
                <tr>
                  <td className="border border-slate-400 p-1.5 font-semibold">Retorno Justo al Capital Invertido (WACC 11% Anual)</td>
                  <td className="border border-slate-400 p-1.5 text-right font-mono">Bs. {fmt(allowedReturn, 2)}</td>
                  <td className="border border-slate-400 p-1.5 text-right font-mono">{fmt((allowedReturn / regulatoryCost) * 100, 1)}%</td>
                </tr>
                <tr className="bg-slate-200 font-bold border-t-2 border-slate-900 text-slate-950">
                  <td className="border border-slate-400 p-1.5 font-black">COSTO ECONÓMICO REGULATORIO TOTAL</td>
                  <td className="border border-slate-400 p-1.5 text-right font-mono font-black">Bs. {fmt(regulatoryCost, 2)}</td>
                  <td className="border border-slate-400 p-1.5 text-right font-mono font-black">100.0%</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Bloque Oficial de Firmas */}
          <div className="pt-12 grid grid-cols-3 gap-6 text-center text-xs">
            <div className="border-t border-slate-900 pt-2">
              <strong>POR EL EJECUTIVO MUNICIPAL</strong><br/>
              <span className="text-[11px] text-slate-600">Gobierno Autónomo Municipal de Sucre</span>
            </div>
            <div className="border-t border-slate-900 pt-2">
              <strong>POR LA FEDERACIÓN DE CHOFERES</strong><br/>
              <span className="text-[11px] text-slate-600">Sindicatos San Cristóbal y Sucre</span>
            </div>
            <div className="border-t border-slate-900 pt-2">
              <strong>POR LA CONSULTORÍA TÉCNICA</strong><br/>
              <span className="text-[11px] text-slate-600">Ecotraffic Consultoría</span>
            </div>
          </div>

        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODALES INTERACTIVOS DE AUTENTICACIÓN, EDICIÓN Y GESTOR DE ESCENARIOS      */}
      {/* ========================================================================= */}
      
      {/* Modal de Autenticación */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      {/* Panel de Gestión de Usuarios Admin & SuperAdmin */}
      <AdminUsersPanel
        isOpen={isAdminPanelOpen}
        onClose={() => setIsAdminPanelOpen(false)}
        currentUserRole={activeRole}
        currentUserEmail={userEmail}
        scenarios={scenarios}
        activeScenarioId={activeScenarioId}
        onSaveScenario={handleSaveScenario}
        onDeleteScenario={handleDeleteScenario}
        onSelectScenario={(scId) => setActiveScenarioId(scId)}
      />

      {/* Modal Informe Ejecutivo de Variación de Precio Legal */}
      <ExecutivePriceReportModal
        isOpen={isPriceReportOpen}
        onClose={() => setIsPriceReportOpen(false)}
        report={activePriceReport}
      />

      {/* Modal Gestor de Escenarios Dinámicos */}
      <ScenarioManagerModal
        isOpen={isScenarioModalOpen}
        onClose={() => setIsScenarioModalOpen(false)}
        scenarios={scenarios}
        activeScenarioId={activeScenarioId}
        baseFuelPrice={params.fuel_price_bs_l}
        onSaveScenario={handleSaveScenario}
        onDeleteScenario={handleDeleteScenario}
        onSelectScenario={(scId) => setActiveScenarioId(scId)}
      />

      {/* Modal de Importación Masiva Estructurada (.xlsx) */}
      <ImportExcelModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        params={params}
        onImportApplied={({ appliedValues, otherFixedMonthlyBs, auditEntries }) => {
          setParams((prev) => {
            const next: SystemParameters = {
              ...prev,
              ...appliedValues,
              version: prev.version + 1,
            };
            if (otherFixedMonthlyBs !== undefined) {
              next.other_fixed_monthly_bs = otherFixedMonthlyBs;
            } else {
              next.other_fixed_monthly_bs = computeOtherFixedMonthly(next);
            }
            return next;
          });
          if (auditEntries.length > 0) {
            setLogs((prev) => [...auditEntries.reverse(), ...prev]);
          }
          setStatusMessage({
            text: `Importación masiva aplicada exitosamente (${Object.keys(appliedValues).length} parámetros auditados).`,
            type: 'success',
          });
        }}
      />

      {/* Modal de Edición de Parámetros */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200">
            <div className="bg-slate-950 text-white px-6 py-4 flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold">Modificar Parámetro Oficial</h3>
                <p className="text-[11px] text-slate-400">El cambio quedará registrado en la bitácora de auditoría</p>
              </div>
              <button 
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-white font-bold text-xl"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveParameter} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Parámetro Seleccionado:
                </label>
                <div className="p-2.5 bg-slate-100 rounded-xl text-xs font-mono font-bold text-slate-900">
                  {editField}
                </div>
                {editField === 'turns_day' && (
                  <p className="text-[11px] text-blue-700 bg-blue-50 border border-blue-200 rounded-xl p-2 mt-2 font-medium">
                    Acoplamiento operativo activo: modificar las vueltas/día ajustará proporcionalmente los km/día de red y el costo mensual de combustible.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Nuevo Valor Propuesto:
                </label>
                <input 
                  type="number" 
                  step="any"
                  value={editValue}
                  onChange={e => setEditValue(Number(e.target.value))}
                  required
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-mono font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <span className="text-[10px] text-slate-500 block mt-1">
                  Rango permitido: {PARAMETER_RANGES[editField].min} – {PARAMETER_RANGES[editField].max} {PARAMETER_RANGES[editField].unit}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                    Fuente Documental:
                  </label>
                  <input
                    type="text"
                    value={editSourceName}
                    onChange={e => setEditSourceName(e.target.value)}
                    placeholder="Ej: Resolución ANH / Acta"
                    className="w-full p-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                    Responsable:
                  </label>
                  <input
                    type="text"
                    value={editSourceResponsible}
                    onChange={e => setEditSourceResponsible(e.target.value)}
                    placeholder="Ej: GAM Sucre"
                    className="w-full p-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Fecha de Fuente:
                </label>
                <input
                  type="date"
                  value={editSourceDate}
                  onChange={e => setEditSourceDate(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Justificación Técnica Obligatoria:
                </label>
                <textarea 
                  rows={3}
                  value={justification}
                  onChange={e => setJustification(e.target.value)}
                  placeholder="Fundamente el motivo o acuerdo de mesa para este ajuste..."
                  required
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <span className="text-[10px] text-slate-400 block mt-1">
                  Mínimo 10 caracteres requeridos para trazabilidad municipal.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl disabled:opacity-50 transition-all shadow-md active:scale-95"
                >
                  {isSubmitting ? 'Guardando...' : 'Confirmar & Registrar Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Asistente IA Integrado Tarify OS v4.0 */}
      <AiAssistantWidget />

    </div>
  );
}
