module.exports = function(grunt) {

  grunt.initConfig({

    clean: ["public/assets", "var/cache/grunt"],


    concat: {
      js: {
        options: {
          separator: ';'
        },
        nonull: true,
        src: [
          'node_modules/jquery/dist/jquery.js',
          'node_modules/highcharts/highcharts.js',
          'node_modules/highchartTable/jquery.highchartTable.js',
          'node_modules/d3/d3.v2.js',
          'assets/js/charts.js',
          'assets/js/map.js'
        ],
        dest: 'var/cache/grunt/main.js'
      }
    },
     uglify: {
      js: {
        files: {
          '<%= concat.js.dest %>': ['<%= concat.js.dest %>']
        }
      }
    },

    filerev: {
      options: {
        algorithm: 'sha1',
        length: 8
      },
      js: {
          src: 'var/cache/grunt/main.js',
          dest: 'public/assets/js/'
      }
    },

    watch: {
      js: {
        files: ['assets/js/charts.js', 'assets/js/map.js'],
        tasks: ['dev']
      },
      gruntfile: { files: ['Gruntfile.js'], tasks: ['dev']  }
    },

    jshint: {
      options: {
        jshintrc: true
      },
      src: ['assets/js/charts.js', 'assets/js/map.js']
    },

    shell: {
        atoum: {
            options: {
                stdout: true,
                failOnError: true
            },
            command: './bin/atoum'
        },
        coke: {
            options: {
                stdout: true,
                failOnError: true
            },
            command: './bin/coke'
        }
    }
  });

  grunt.loadNpmTasks('grunt-contrib-concat');
  grunt.loadNpmTasks('grunt-contrib-uglify');
  grunt.loadNpmTasks('grunt-contrib-watch');
  grunt.loadNpmTasks('grunt-contrib-clean');
  grunt.loadNpmTasks('grunt-filerev');
  grunt.loadNpmTasks('grunt-shell');
  grunt.loadNpmTasks('grunt-contrib-jshint');

  grunt.registerTask('test', ['shell:atoum']);
  grunt.registerTask('lint', ['shell:coke', 'jshint']);
  grunt.registerTask('common', ['clean', 'concat']);
  grunt.registerTask('dev', ['common', 'filerev']);
  grunt.registerTask('default', ['common', 'uglify', 'filerev']);

};
