"""Paths for every script here: ROOT is the repository, and the scripts work in a
scratch folder (--scratch DIR, else ./industry-scratch), which is never committed."""
import os,sys,pathlib
ROOT=str(pathlib.Path(__file__).resolve().parents[2])
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
d=os.environ.get('INDUSTRY_SCRATCH','industry-scratch')
if '--scratch' in sys.argv:
  i=sys.argv.index('--scratch');d=sys.argv[i+1];del sys.argv[i:i+2]
os.environ['INDUSTRY_SCRATCH']=os.path.abspath(d);os.makedirs(d,exist_ok=True);os.chdir(d)
# Sheds still in the city's file that the 2022 scan shows as open yard: two at Packer, one on Navy Yard Pier 6
PULLED_DOWN=[17814,17314,546236]+[418103,418210,418601,419812]   # the last three are the legs of the Navy Yard gantry crane
