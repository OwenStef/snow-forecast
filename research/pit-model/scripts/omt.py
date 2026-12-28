import omfiles,fsspec,time,numpy as np
B="openmeteo/data/"
fs=fsspec.filesystem("s3",anon=True,client_kwargs={"region_name":"us-west-2"},skip_instance_cache=True)
def t(p,idx):
    a=time.time(); r=omfiles.OmFileReader.from_fsspec(fs,B+p); print(p,r.shape,r.chunks); x=r[idx]; print(x.ravel()[:8],time.time()-a)
if __name__=='__main__':
    t("copernicus_era5/static/HSURF.om",(slice(520,522),slice(270,275)))
    t("copernicus_era5/temperature_2m/year_2021.om",(slice(520,521),slice(270,271),slice(0,2000)))
    t("ecmwf_ifs/static/HSURF.om",(slice(0,1),slice(100000,100005)))
    t("ecmwf_ifs/precipitation/year_2021.om",(slice(0,1),slice(1000000,1000001),slice(0,2000)))
    t("ecmwf_ifs/precipitation/chunk_921.om",(slice(0,1),slice(1000000,1000001),slice(0,500)))
    t("ncep_hrrr_conus/temperature_2m/chunk_3300.om",(slice(500,501),slice(500,501),slice(0,100)))
