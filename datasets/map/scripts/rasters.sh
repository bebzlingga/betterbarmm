# terrain (Copernicus GLO-30) and land cover (ESA WorldCover 2021), from the Planetary Computer mirror; the S3 originals are slow from here
cd "$(dirname "$0")"
tok() { curl -s https://planetarycomputer.microsoft.com/api/sas/v1/token/$1 | python3 -I -c "import json,sys;print(json.load(sys.stdin)['token'])"; }
D=$(tok cop-dem-glo-30); C=$(tok esa-worldcover)
for t in N03E117 N03E120 N03E123 N06E117 N06E120 N06E123; do echo "https://ai4edataeuwest.blob.core.windows.net/esa-worldcover/v200/2021/map/ESA_WorldCover_10m_2021_v200_${t}_Map.tif?$C src/wc_$t.tif"; done > src/list
for la in 04 05 06 07 08; do for lo in 117 118 119 120 121 122 123 124 125; do echo "https://elevationeuwest.blob.core.windows.net/copernicus-dem/COP30_hh/Copernicus_DSM_COG_10_N${la}_00_E${lo}_00_DEM.tif?$D src/dem_${la}_$lo.tif"; done; done >> src/list
xargs -P 10 -n 2 sh -c 'curl -sf --retry 4 -o "$1" "$0" || echo "none $1"' < src/list; rm src/list
