FROM node:22-alpine AS web
WORKDIR /web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY . .
RUN dotnet publish src/OpsIq.Api/OpsIq.Api.csproj -c Release -o /app/publish


FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app                                                                            
COPY --from=build /app/publish .
COPY --from=web /web/dist ./wwwroot
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080                                                           
ENTRYPOINT ["dotnet", "OpsIq.Api.dll"]