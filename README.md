# Amazon Reviews Big Data

## Project description

Distributed analysis of Amazon Reviews 2023
using Hadoop HDFS, YARN, Java MapReduce and Apache Iceberg.

## Dataset

Amazon Reviews 2023 - Appliances category.

## Technologies

- Docker and Docker Compose
- Hadoop HDFS
- Hadoop YARN
- Java MapReduce
- Python
- Apache Iceberg
- Spark SQL
- Streamlit

## Architecture

- Bronze: Raw Amazon reviews stored in HDFS.
- Silver: Cleaned and validated reviews.
- Gold: Analytical results produced by MapReduce.

## Current progress

- Hadoop environment configured with Docker.
- NameNode, DataNode, ResourceManager and NodeManager running.
- HDFS Bronze, Silver and Gold directories created.
- Appliances dataset downloaded and loaded into HDFS Bronze.
- HDFS data access verified.

## Team

- Iheb Fathallah
- Amir Boussoffara