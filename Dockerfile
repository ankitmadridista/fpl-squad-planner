FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

COPY backend/Directory.Packages.props backend/
COPY backend/Directory.Build.props backend/
COPY backend/FplHorizon.sln backend/
COPY backend/src/FplHorizon.Domain/FplHorizon.Domain.csproj backend/src/FplHorizon.Domain/
COPY backend/src/FplHorizon.Application/FplHorizon.Application.csproj backend/src/FplHorizon.Application/
COPY backend/src/FplHorizon.Infrastructure/FplHorizon.Infrastructure.csproj backend/src/FplHorizon.Infrastructure/
COPY backend/src/FplHorizon.Api/FplHorizon.Api.csproj backend/src/FplHorizon.Api/

RUN dotnet restore backend/src/FplHorizon.Api/FplHorizon.Api.csproj

COPY backend/ backend/
RUN dotnet publish backend/src/FplHorizon.Api/FplHorizon.Api.csproj -c Release -o /app/publish /p:UseAppHost=false
