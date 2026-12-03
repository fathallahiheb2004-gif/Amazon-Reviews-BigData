
package tn.bigdata;

import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

import org.apache.hadoop.conf.Configuration;
import org.apache.hadoop.fs.Path;
import org.apache.hadoop.io.DoubleWritable;
import org.apache.hadoop.io.LongWritable;
import org.apache.hadoop.io.Text;
import org.apache.hadoop.mapreduce.Job;
import org.apache.hadoop.mapreduce.Mapper;
import org.apache.hadoop.mapreduce.Reducer;
import org.apache.hadoop.mapreduce.lib.input.FileInputFormat;
import org.apache.hadoop.mapreduce.lib.output.FileOutputFormat;

public class TfIdf {

    private static final String TOTAL_PRODUCTS_KEY =
            "tfidf.total.products";

    public enum TfIdfCounter {
        PRODUCT_COUNT
    }

    // ==================================================
    // JOB 1 : CALCUL DU TF
    // ==================================================

    public static class TFMapper
            extends Mapper<LongWritable, Text, Text, Text> {

        @Override
        protected void map(
                LongWritable key,
                Text value,
                Context context
        ) throws IOException, InterruptedException {

            // Format : productId    word    frequency
            String[] parts = value.toString().split("\t", -1);

            if (parts.length != 3) {
                return;
            }

            String productId = parts[0].trim();
            String word = parts[1].trim();

            long frequency;

            try {
                frequency = Long.parseLong(parts[2].trim());
            } catch (NumberFormatException e) {
                return;
            }

            if (productId.isEmpty() || word.isEmpty()
                    || frequency <= 0) {
                return;
            }

            // Cle : productId
            // Valeur : word + frequency
            context.write(
                    new Text(productId),
                    new Text(word + "\t" + frequency)
            );
        }
    }

    public static class TFReducer
            extends Reducer<Text, Text, Text, DoubleWritable> {

        @Override
        protected void reduce(
                Text key,
                Iterable<Text> values,
                Context context
        ) throws IOException, InterruptedException {

            Map<String, Long> frequencies = new HashMap<>();

            long totalWords = 0;

            // Regrouper les frequences des mots du produit
            for (Text value : values) {

                String[] parts = value.toString().split("\t", -1);

                if (parts.length != 2) {
                    continue;
                }

                String word = parts[0].trim();
                long frequency;

                try {
                    frequency = Long.parseLong(parts[1].trim());
                } catch (NumberFormatException e) {
                    continue;
                }

                if (word.isEmpty() || frequency <= 0) {
                    continue;
                }

                frequencies.merge(
                        word,
                        frequency,
                        Long::sum
                );

                totalWords += frequency;
            }

            if (totalWords <= 0) {
                return;
            }

            // Compter un produit distinct
            context.getCounter(
                    TfIdfCounter.PRODUCT_COUNT
            ).increment(1);

            // Calculer TF pour chaque mot du produit
            for (Map.Entry<String, Long> entry
                    : frequencies.entrySet()) {

                String word = entry.getKey();
                long frequency = entry.getValue();

                double tf = (double) frequency / totalWords;

                // Sortie : productId    word    TF
                context.write(
                        new Text(key.toString() + "\t" + word),
                        new DoubleWritable(tf)
                );
            }
        }
    }

    // ==================================================
    // JOB 2 : CALCUL DU DF, IDF ET TF-IDF
    // ==================================================

    public static class IDFMapper
            extends Mapper<LongWritable, Text, Text, Text> {

        @Override
        protected void map(
                LongWritable key,
                Text value,
                Context context
        ) throws IOException, InterruptedException {

            // Format : productId    word    TF
            String[] parts = value.toString().split("\t", -1);

            if (parts.length != 3) {
                return;
            }

            String productId = parts[0].trim();
            String word = parts[1].trim();

            double tf;

            try {
                tf = Double.parseDouble(parts[2].trim());
            } catch (NumberFormatException e) {
                return;
            }

            if (productId.isEmpty() || word.isEmpty()
                    || tf <= 0
                    || Double.isNaN(tf)
                    || Double.isInfinite(tf)) {
                return;
            }

            // Cle : word
            // Valeur : productId + TF
            context.write(
                    new Text(word),
                    new Text(productId + "\t" + tf)
            );
        }
    }

    public static class IDFReducer
            extends Reducer<Text, Text, Text, DoubleWritable> {

        private long totalProducts;

        @Override
        protected void setup(Context context)
                throws IOException, InterruptedException {

            totalProducts = context.getConfiguration().getLong(
                    TOTAL_PRODUCTS_KEY,
                    0
            );
        }

        @Override
        protected void reduce(
                Text key,
                Iterable<Text> values,
                Context context
        ) throws IOException, InterruptedException {

            // Un mot peut apparaitre dans plusieurs produits.
            // La Map evite de compter deux fois le meme produit.
            Map<String, Double> products = new HashMap<>();

            for (Text value : values) {

                String[] parts = value.toString().split("\t", -1);

                if (parts.length != 2) {
                    continue;
                }

                String productId = parts[0].trim();
                double tf;

                try {
                    tf = Double.parseDouble(parts[1].trim());
                } catch (NumberFormatException e) {
                    continue;
                }

                if (productId.isEmpty()
                        || tf <= 0
                        || Double.isNaN(tf)
                        || Double.isInfinite(tf)) {
                    continue;
                }

                products.put(productId, tf);
            }

            // DF = nombre de produits contenant le mot
            long df = products.size();

            if (df == 0 || totalProducts == 0) {
                return;
            }

            // IDF = ln(N / DF)
            double idf = Math.log(
                    (double) totalProducts / df
            );

            // Calculer TF-IDF pour chaque produit
            for (Map.Entry<String, Double> entry
                    : products.entrySet()) {

                String productId = entry.getKey();
                double tf = entry.getValue();

                double tfidf = tf * idf;

                // Sortie : productId    word    TF-IDF
                context.write(
                        new Text(productId + "\t" + key.toString()),
                        new DoubleWritable(tfidf)
                );
            }
        }
    }

    // ==================================================
    // MAIN : EXECUTION DES DEUX JOBS
    // ==================================================

    public static void main(String[] args) throws Exception {

        if (args.length != 3) {

            System.err.println(
                    "Usage: TfIdf <input> <intermediate> <output>"
            );

            System.exit(2);
        }

        Configuration conf = new Configuration();

        // --------------------------------------------------
        // JOB 1 : TF
        // --------------------------------------------------

        Job job1 = Job.getInstance(
                conf,
                "TF Calculation per Product"
        );

        job1.setJarByClass(TfIdf.class);

        job1.setMapperClass(TFMapper.class);
        job1.setReducerClass(TFReducer.class);

        job1.setMapOutputKeyClass(Text.class);
        job1.setMapOutputValueClass(Text.class);

        job1.setOutputKeyClass(Text.class);
        job1.setOutputValueClass(DoubleWritable.class);

        FileInputFormat.addInputPath(
                job1,
                new Path(args[0])
        );

        FileOutputFormat.setOutputPath(
                job1,
                new Path(args[1])
        );

        System.out.println("Starting Job 1: TF calculation...");

        if (!job1.waitForCompletion(true)) {
            System.exit(1);
        }

        // Recuperer le nombre de produits distincts
        long totalProducts = job1.getCounters()
                .findCounter(TfIdfCounter.PRODUCT_COUNT)
                .getValue();

        System.out.println(
                "Total products: " + totalProducts
        );

        if (totalProducts == 0) {
            System.err.println("No products found!");
            System.exit(1);
        }

        // Transmettre N au deuxieme Job
        conf.setLong(
                TOTAL_PRODUCTS_KEY,
                totalProducts
        );

        // --------------------------------------------------
        // JOB 2 : IDF ET TF-IDF
        // --------------------------------------------------

        Job job2 = Job.getInstance(
                conf,
                "IDF and TF-IDF Calculation"
        );

        job2.setJarByClass(TfIdf.class);

        job2.setMapperClass(IDFMapper.class);
        job2.setReducerClass(IDFReducer.class);

        job2.setMapOutputKeyClass(Text.class);
        job2.setMapOutputValueClass(Text.class);

        job2.setOutputKeyClass(Text.class);
        job2.setOutputValueClass(DoubleWritable.class);

        FileInputFormat.addInputPath(
                job2,
                new Path(args[1])
        );

        FileOutputFormat.setOutputPath(
                job2,
                new Path(args[2])
        );

        System.out.println(
                "Starting Job 2: IDF and TF-IDF calculation..."
        );

        System.exit(
                job2.waitForCompletion(true) ? 0 : 1
        );
    }
}
